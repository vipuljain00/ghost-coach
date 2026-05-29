package com.playmotech.ghost_coach.chat.service;

import com.playmotech.ghost_coach.common.entity.ChatMessage;
import com.playmotech.ghost_coach.common.entity.CoachingSession;
import com.playmotech.ghost_coach.common.entity.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.chat.messages.SystemMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.content.Media;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.stereotype.Service;
import org.springframework.util.MimeTypeUtils;
import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class GeminiChatService {

    private final ChatModel chatModel;

    public String generateReply(User user, CoachingSession session, List<ChatMessage> conversationHistory) {
        String reportContext = (session.getReport() == null || session.getReport().getRawReportJson() == null)
                ? "No report available."
                : session.getReport().getRawReportJson();

        String systemPrompt = String.format(
                "You are an expert sports coach specializing in %s. " +
                "You are holding a follow-up conversation with the athlete %s (Position: %s, Experience: %s, Age: %d).\n" +
                "Below are the details of the player's recent posture/technique analysis session:\n" +
                "--- POSTURE ANALYSIS REPORT ---\n" +
                "%s\n" +
                "-------------------------------\n\n" +
                "Provide detailed, specific, and actionable advice to help them address the priority correction, perform the drill correctly, or warm up properly. " +
                "Tailor all terms, tips, and exercises specifically to the sport of %s. " +
                "Keep your answers concise, practical, and highly encouraging.",
                user.getSport(),
                user.getFullName(),
                user.getPosition(),
                user.getExperienceLevel(),
                user.getAge(),
                reportContext,
                user.getSport()
        );

        List<Message> messages = new ArrayList<>();
        messages.add(new SystemMessage(systemPrompt));

        for (int i = 0; i < conversationHistory.size(); i++) {
            ChatMessage msg = conversationHistory.get(i);
            if ("player".equals(msg.getSender())) {
                // If it is the latest user query, attach the stance image context for multimodal reasoning
                if (i == conversationHistory.size() - 1) {
                    Media media = new Media(
                            MimeTypeUtils.parseMimeType(session.getImageContentType()),
                            new ByteArrayResource(session.getImageData())
                    );
                    UserMessage userMessage = UserMessage.builder()
                            .text(msg.getMessageText())
                            .media(media)
                            .build();
                    messages.add(userMessage);
                } else {
                    messages.add(new UserMessage(msg.getMessageText()));
                }
            } else if ("coach".equals(msg.getSender())) {
                messages.add(new AssistantMessage(msg.getMessageText()));
            }
        }

        try {
            log.info("Sending chat query containing {} messages to Gemini API for user: {}", messages.size(), user.getEmail());
            ChatResponse chatResponse = chatModel.call(new Prompt(messages));
            
            if (chatResponse == null || chatResponse.getResult() == null || chatResponse.getResult().getOutput() == null) {
                throw new RuntimeException("Empty response from Gemini API");
            }
            
            return chatResponse.getResult().getOutput().getText();
        } catch (Exception e) {
            log.error("Failed to generate chat reply from Gemini API", e);
            throw new RuntimeException("AI Coach failed to respond. Please verify your connection and try again.", e);
        }
    }
}
