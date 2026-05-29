package com.playmotech.ghost_coach.chat.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatReplyResponse {
    
    private String reply;
    private Long chatId;
}
