package com.playmotech.ghost_coach.coaching.service;

import com.playmotech.ghost_coach.coaching.dto.CoachingReportResponse;
import com.playmotech.ghost_coach.coaching.dto.AiReportResponse;
import com.playmotech.ghost_coach.coaching.dto.SessionResponse;
import com.playmotech.ghost_coach.coaching.dto.ChatResponse;
import com.playmotech.ghost_coach.coaching.dto.ChatMessageResponse;
import com.playmotech.ghost_coach.coaching.dto.PaginatedResponse;
import com.playmotech.ghost_coach.common.entity.CoachingSession;
import com.playmotech.ghost_coach.common.entity.Report;
import com.playmotech.ghost_coach.common.entity.User;
import com.playmotech.ghost_coach.common.exception.BadRequestException;
import com.playmotech.ghost_coach.common.exception.ResourceNotFoundException;
import com.playmotech.ghost_coach.common.exception.UnauthorizedException;
import com.playmotech.ghost_coach.common.repository.CoachingSessionRepository;
import com.playmotech.ghost_coach.common.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import java.io.IOException;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class CoachingService {

    private final CoachingSessionRepository coachingSessionRepository;
    private final UserRepository userRepository;
    private final GeminiVisionService geminiVisionService;

    // 5MB Limit
    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024;

    @Transactional
    public SessionResponse uploadStanceImage(MultipartFile file, String userContext) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        log.info("Processing stance upload request from user: {}", email);

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));

        // Validation 1: Check if file is empty
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Uploaded stance image file cannot be empty.");
        }

        // Validation 2: Check content type
        String contentType = file.getContentType();
        if (contentType == null || (!contentType.equals("image/jpeg") && !contentType.equals("image/png")
                && !contentType.equals("image/jpg"))) {
            throw new BadRequestException("Only JPEG and PNG images are supported.");
        }

        // Validation 3: Check file size
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new BadRequestException("Image file size exceeds the maximum limit of 5MB.");
        }

        try {
            byte[] imageData = file.getBytes();

            // Invoke Gemini Vision Analysis Service
            GeminiVisionService.VisionAnalysisResult analysisResult = geminiVisionService.analyzeStance(user, imageData,
                    contentType, userContext);
            AiReportResponse parsedReport = analysisResult.getReport();

            // AI-generated session title fallback
            String title = parsedReport.getTitle();
            if (title == null || title.trim().isEmpty()) {
                title = user.getSport() + " Technique Analysis";
            }

            // Construct Report entity
            Report report = Report.builder()
                    .overallScore(parsedReport.getOverallScore())
                    .strengths(parsedReport.getStrengths())
                    .areasToImprove(parsedReport.getAreasToImprove())
                    .priorityFix(parsedReport.getPriorityFix())
                    .drillSuggestion(parsedReport.getDrillSuggestion())
                    .confidenceLevel(parsedReport.getConfidenceLevel())
                    .rawReportJson(analysisResult.getRawJson())
                    .build();

            // Construct CoachingSession entity
            CoachingSession coachingSession = CoachingSession.builder()
                    .user(user)
                    .title(title)
                    .imageData(imageData)
                    .imageContentType(contentType)
                    .report(report)
                    .build();

            // Persist CoachingSession (Report is cascade persisted)
            CoachingSession savedSession = coachingSessionRepository.save(coachingSession);
            log.info("Successfully saved coaching session. ID: {}, Title: {}", savedSession.getId(), title);

            return mapToSessionResponse(savedSession);

        } catch (IOException e) {
            log.error("Failed to read image bytes during upload", e);
            throw new BadRequestException("Could not read image file. Please try uploading a valid file.");
        }
    }

    @Transactional(readOnly = true)
    public PaginatedResponse<SessionResponse> getSessionsHistory(int page, int size) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        log.info("Fetching session history for user: {}", email);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));
        
        PageRequest pageRequest = PageRequest.of(page, size);
        Page<CoachingSession> sessions = coachingSessionRepository.findByUserOrderByCreatedAtDesc(user, pageRequest);
        
        Page<SessionResponse> mappedPage = sessions.map(this::mapToSessionSummaryResponse);
        
        return PaginatedResponse.<SessionResponse>builder()
                .content(mappedPage.getContent())
                .page(mappedPage.getNumber())
                .size(mappedPage.getSize())
                .totalElements(mappedPage.getTotalElements())
                .totalPages(mappedPage.getTotalPages())
                .last(mappedPage.isLast())
                .build();
    }

    @Transactional(readOnly = true)
    public SessionResponse getSessionDetails(Long sessionId) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        log.info("Fetching session details. ID: {}, User: {}", sessionId, email);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));
        CoachingSession session = getSessionAndVerifyOwner(user, sessionId);
        return mapToSessionResponse(session);
    }

    @Transactional(readOnly = true)
    public CoachingSession getSessionImage(Long sessionId) {
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        log.info("Fetching session image bytes. ID: {}, User: {}", sessionId, email);
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + email));
        return getSessionAndVerifyOwner(user, sessionId);
    }

    private CoachingSession getSessionAndVerifyOwner(User user, Long sessionId) {
        CoachingSession session = coachingSessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Coaching session not found with ID: " + sessionId));

        if (!session.getUser().getId().equals(user.getId())) {
            throw new UnauthorizedException("You are not authorized to access this coaching session.");
        }
        return session;
    }

    private SessionResponse mapToSessionSummaryResponse(CoachingSession session) {
        Report report = session.getReport();
        CoachingReportResponse reportDto = CoachingReportResponse.builder()
                .overallScore(report.getOverallScore())
                .priorityFix(report.getPriorityFix())
                .confidenceLevel(report.getConfidenceLevel())
                .build();

        return SessionResponse.builder()
                .id(session.getId())
                .title(session.getTitle())
                .createdAt(session.getCreatedAt())
                .report(reportDto)
                .chats(null)
                .build();
    }

    private SessionResponse mapToSessionResponse(CoachingSession session) {
        Report report = session.getReport();
        CoachingReportResponse reportDto = CoachingReportResponse.builder()
                .overallScore(report.getOverallScore())
                .strengths(report.getStrengths())
                .areasToImprove(report.getAreasToImprove())
                .priorityFix(report.getPriorityFix())
                .drillSuggestion(report.getDrillSuggestion())
                .confidenceLevel(report.getConfidenceLevel())
                .build();

        List<ChatResponse> chatDtos = session.getChats() == null ? List.of()
                : session.getChats().stream()
                        .map(chat -> ChatResponse.builder()
                                .id(chat.getId())
                                .title(chat.getTitle())
                                .createdAt(chat.getCreatedAt())
                                .build())
                        .collect(Collectors.toList());

        return SessionResponse.builder()
                .id(session.getId())
                .title(session.getTitle())
                .createdAt(session.getCreatedAt())
                .report(reportDto)
                .chats(chatDtos)
                .build();
    }
}
