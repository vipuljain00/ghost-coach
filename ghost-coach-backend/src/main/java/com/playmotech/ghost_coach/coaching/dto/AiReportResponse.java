package com.playmotech.ghost_coach.coaching.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiReportResponse {
    
    private String title;
    private Double overallScore;
    private List<String> strengths;
    private List<String> areasToImprove;
    private String priorityFix;
    private String drillSuggestion;
    private String confidenceLevel;
}
