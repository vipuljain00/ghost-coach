package com.playmotech.ghost_coach.chat.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatRequest {
    
    @NotBlank(message = "Message text cannot be blank")
    @Size(max = 2000, message = "Message must not exceed 2000 characters")
    private String message;

    private Long chatId;
}
