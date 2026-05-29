package com.playmotech.ghost_coach.common.entity;

import com.playmotech.ghost_coach.common.converter.JsonListConverter;
import jakarta.persistence.*;
import lombok.*;
import java.util.List;

@Entity
@Table(name = "reports")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Report extends BaseEntity {

    @Column(name = "overall_score", nullable = false)
    private Double overallScore;

    @Convert(converter = JsonListConverter.class)
    @Column(name = "strengths", columnDefinition = "TEXT")
    private List<String> strengths;

    @Convert(converter = JsonListConverter.class)
    @Column(name = "areas_to_improve", columnDefinition = "TEXT")
    private List<String> areasToImprove;

    @Column(name = "priority_fix", nullable = false, length = 1000)
    private String priorityFix;

    @Column(name = "drill_suggestion", nullable = false, length = 1500)
    private String drillSuggestion;

    @Column(name = "confidence_level", nullable = false, length = 20)
    private String confidenceLevel;

    @Column(name = "raw_report_json", columnDefinition = "TEXT")
    private String rawReportJson;
}
