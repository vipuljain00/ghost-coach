package com.playmotech.ghost_coach.chat.controller;

import com.playmotech.ghost_coach.chat.dto.ChatRequest;
import com.playmotech.ghost_coach.chat.dto.ChatReplyResponse;
import com.playmotech.ghost_coach.coaching.dto.ChatMessageResponse;
import com.playmotech.ghost_coach.chat.service.ChatService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@Slf4j
@RestController
@RequiredArgsConstructor
public class ChatController {

    private final ChatService chatService;

    @PostMapping("/api/sessions/{sessionId}/chat")
    public ResponseEntity<ChatReplyResponse> sendChatMessage(
            @PathVariable("sessionId") Long sessionId,
            @Valid @RequestBody ChatRequest request) {
        log.info("Received request to send chat message for session ID: {}", sessionId);
        ChatReplyResponse response = chatService.sendChatMessage(sessionId, request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/api/chats/{chatId}/messages")
    public ResponseEntity<List<ChatMessageResponse>> getChatMessages(@PathVariable("chatId") Long chatId) {
        log.info("Received request to retrieve messages for chat ID: {}", chatId);
        List<ChatMessageResponse> messages = chatService.getChatMessages(chatId);
        return ResponseEntity.ok(messages);
    }
}
