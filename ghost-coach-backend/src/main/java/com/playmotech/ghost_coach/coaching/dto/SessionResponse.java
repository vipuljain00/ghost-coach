package com.playmotech.ghost_coach.coaching.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SessionResponse {
    
    private Long id;
    private String title;
    private LocalDateTime createdAt;
    private CoachingReportResponse report;
    private List<ChatResponse> chats;
}
