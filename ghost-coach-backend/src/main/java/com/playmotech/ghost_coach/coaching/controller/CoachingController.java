package com.playmotech.ghost_coach.coaching.controller;

import com.playmotech.ghost_coach.coaching.dto.PaginatedResponse;
import com.playmotech.ghost_coach.coaching.dto.SessionResponse;
import com.playmotech.ghost_coach.coaching.service.CoachingService;
import com.playmotech.ghost_coach.common.entity.CoachingSession;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/sessions")
@RequiredArgsConstructor
public class CoachingController {

    private final CoachingService coachingService;

    @PostMapping("/upload")
    public ResponseEntity<SessionResponse> uploadStanceImage(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "userContext", required = false) String userContext) {
        log.info("Received request to upload stance image");
        SessionResponse response = coachingService.uploadStanceImage(file, userContext);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<PaginatedResponse<SessionResponse>> getSessionsHistory(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        log.info("Received request to get sessions history");
        PaginatedResponse<SessionResponse> history = coachingService.getSessionsHistory(page, size);
        return ResponseEntity.ok(history);
    }

    @GetMapping("/{id}")
    public ResponseEntity<SessionResponse> getSessionDetails(@PathVariable("id") Long id) {
        log.info("Received request to get session details: {}", id);
        SessionResponse response = coachingService.getSessionDetails(id);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}/image")
    public ResponseEntity<byte[]> getSessionImage(@PathVariable("id") Long id) {
        log.info("Received request to get session image data: {}", id);
        CoachingSession session = coachingService.getSessionImage(id);

        byte[] imageBytes = session.getImageData();
        String contentType = session.getImageContentType();

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType(contentType));
        headers.setContentLength(imageBytes.length);

        // Cache images to improve performance
        headers.setCacheControl("max-age=31536000, must-revalidate");

        return new ResponseEntity<>(imageBytes, headers, HttpStatus.OK);
    }
}
