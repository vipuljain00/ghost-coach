package com.playmotech.ghost_coach.chat.service;

import com.playmotech.ghost_coach.chat.dto.ChatRequest;
import com.playmotech.ghost_coach.chat.dto.ChatReplyResponse;
import com.playmotech.ghost_coach.coaching.dto.ChatMessageResponse;
import com.playmotech.ghost_coach.common.entity.*;
import com.playmotech.ghost_coach.common.exception.BadRequestException;
import com.playmotech.ghost_coach.common.exception.ResourceNotFoundException;
import com.playmotech.ghost_coach.common.exception.UnauthorizedException;
import com.playmotech.ghost_coach.common.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class ChatService {

    private final ChatRepository chatRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final CoachingSessionRepository coachingSessionRepository;
    private final UserRepository userRepository;
    private final GeminiChatService geminiChatService;

    @Transactional
    public ChatReplyResponse sendChatMessage(Long sessionId, ChatRequest request) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        log.info("Processing chat message for session ID: {} from user: {}", sessionId, email);

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));

        CoachingSession session = coachingSessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Coaching session not found with ID: " + sessionId));

        if (!session.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("You are not authorized to access this coaching session.");
        }

        // Get or create Chat session
        Chat chat;
        if (request.getChatId() != null) {
            chat = chatRepository.findById(request.getChatId())
                    .orElseThrow(() -> new ResourceNotFoundException("Chat not found with ID: " + request.getChatId()));

            // Verify the chat belongs to the specified coaching session
            if (!chat.getCoachingSession().getId().equals(session.getId())) {
                throw new BadRequestException("This chat does not belong to this coaching session.");
            }
        } else {
            // First message: Create a new chat session
            String messageText = request.getMessage().trim();
            // Generate a readable title from the first message (e.g. first 30 characters)
            String chatTitle = messageText.length() > 30 ? messageText.substring(0, 27) + "..." : messageText;
            
            chat = Chat.builder()
                    .coachingSession(session)
                    .title(chatTitle)
                    .build();
            chat = chatRepository.save(chat);
            log.info("Created new Chat session ID: {} with title: {}", chat.getId(), chatTitle);
        }

        // 1. Save Player Message
        ChatMessage playerMessage = ChatMessage.builder()
                .chat(chat)
                .sender("player")
                .messageText(request.getMessage())
                .build();
        chatMessageRepository.save(playerMessage);

        // 2. Fetch past conversation messages (Memory - limit to last 10 messages)
        List<ChatMessage> recentMessages = chatMessageRepository.findByChatOrderByCreatedAtDesc(chat, PageRequest.of(0, 10));
        List<ChatMessage> conversationHistory = new ArrayList<>(recentMessages);
        Collections.reverse(conversationHistory);

        // 3. Delegate response generation to the isolated Gemini Chat Service handler
        String aiReply;
        try {
            aiReply = geminiChatService.generateReply(user, session, conversationHistory);
        } catch (Exception e) {
            log.error("Error communicating with Gemini API during chat session {}, using fallback coach reply", chat.getId(), e);
            aiReply = "I'm sorry, my AI analysis engine is currently experiencing high demand. Please try asking your question again in a moment!";
        }

        // 4. Save AI Response
        ChatMessage coachMessage = ChatMessage.builder()
                .chat(chat)
                .sender("coach")
                .messageText(aiReply)
                .build();
        chatMessageRepository.save(coachMessage);

        return ChatReplyResponse.builder()
                .reply(aiReply)
                .chatId(chat.getId())
                .build();
    }

    @Transactional(readOnly = true)
    public List<ChatMessageResponse> getChatMessages(Long chatId) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        log.info("Fetching messages for chat ID: {} for user: {}", chatId, email);

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));

        Chat chat = chatRepository.findById(chatId)
                .orElseThrow(() -> new ResourceNotFoundException("Chat not found with ID: " + chatId));

        if (!chat.getCoachingSession().getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("You are not authorized to access this chat.");
        }

        List<ChatMessage> messages = chatMessageRepository.findByChatOrderByCreatedAtAsc(chat);
        return messages.stream()
                .map(msg -> ChatMessageResponse.builder()
                        .id(msg.getId())
                        .sender(msg.getSender())
                        .messageText(msg.getMessageText())
                        .createdAt(msg.getCreatedAt())
                        .build())
                .toList();
    }
}
