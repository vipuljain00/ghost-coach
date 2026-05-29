package com.playmotech.ghost_coach.coaching.service;

import com.playmotech.ghost_coach.coaching.dto.AiReportResponse;
import com.playmotech.ghost_coach.common.entity.User;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.messages.SystemMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.ai.chat.model.ChatResponse;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.converter.BeanOutputConverter;
import org.springframework.ai.google.genai.GoogleGenAiChatOptions;
import org.springframework.ai.content.Media;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.stereotype.Service;
import org.springframework.util.MimeTypeUtils;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class GeminiVisionService {

    private final ChatModel chatModel;

    @Data
    @AllArgsConstructor
    public static class VisionAnalysisResult {
        private final AiReportResponse report;
        private final String rawJson;
    }

    public VisionAnalysisResult analyzeStance(User user, byte[] imageData, String contentType, String userContext) {
        log.info("Analyzing stance for user: {}, sport: {}, content-type: {}", user.getEmail(), user.getSport(),
                contentType);

        // Define the output parser to enforce JSON schema format
        BeanOutputConverter<AiReportResponse> converter = new BeanOutputConverter<>(AiReportResponse.class);
        String formatInstructions = converter.getFormat();

        // ── SYSTEM PROMPT ────────────────────────────────────────────────────────────
        // Defines who the model is, the athlete context, and strict output schema.
        // This is passed as system_instruction to Gemini and never mixed with user text.
        String systemPrompt = String.format(
                "You are a professional sports coach specializing in %s. " +
                "Analyze the stance or technique image of the following athlete:\n" +
                "- Name: %s\n" +
                "- Position/Role: %s\n" +
                "- Age: %d years old\n" +
                "- Experience Level: %s\n\n" +
                "Provide specialized, highly personalized analysis suitable for their experience level. " +
                "Your output must be a single, valid JSON object containing the following keys:\n" +
                "- \"title\": A short, descriptive name (max 5-6 words) identifying the specific stance or technique analyzed (e.g. 'Forward Defense Setup', 'Free Throw Release Posture').\n" +
                "- \"overallScore\": A rating out of 10.0 representing the quality of the technique (e.g. 7.5).\n" +
                "- \"strengths\": A JSON array of strings containing 2-3 specific technical things the player is doing well.\n" +
                "- \"areasToImprove\": A JSON array of strings containing 2-3 specific technical improvements needed with clear explanations.\n" +
                "- \"priorityFix\": A string specifying the single most important correction they should focus on next.\n" +
                "- \"drillSuggestion\": A string describing one concrete drill or exercise to address the priority fix.\n" +
                "- \"confidenceLevel\": A string indicating your confidence in the analysis (must be either \"Low\", \"Medium\", or \"High\").\n\n" +
                "Use the schema below for the final formatting details:\n\n%s\n\n" +
                "IMPORTANT: Your response must contain ONLY the valid JSON object conforming to the schema. Do not enclose it in markdown codeblocks (no ```json).",
                user.getSport(),
                user.getFullName(),
                user.getPosition(),
                user.getAge(),
                user.getExperienceLevel(),
                formatInstructions);

        try {
            // Setup multimodal image attachment
            Media media = new Media(MimeTypeUtils.parseMimeType(contentType), new ByteArrayResource(imageData));

            // ── USER PROMPT ───────────────────────────────────────────────────────────
            // This is what the player is "saying" — their own words describing the image.
            // If they left the field blank we use a neutral default.
            String userText = (userContext != null && !userContext.isBlank())
                    ? userContext.trim() + " Please analyze my stance in the attached image."
                    : "Please analyze my stance in the attached image.";

            if (userContext != null && !userContext.isBlank()) {
                log.info("User context hint received: {}", userContext.trim());
            }

            // Build the two-message conversation:
            //   [0] SystemMessage — coaching persona + schema (no image here)
            //   [1] UserMessage   — player's own words + the actual image
            SystemMessage systemMessage = new SystemMessage(systemPrompt);
            UserMessage userMessage = UserMessage.builder()
                    .text(userText)
                    .media(media)
                    .build();

            // Force JSON response format via GoogleGenAiChatOptions
            GoogleGenAiChatOptions options = GoogleGenAiChatOptions.builder()
                    .responseMimeType("application/json")
                    .build();

            log.info("Sending stance image and prompt to Gemini model (system+user turn)...");
            ChatResponse chatResponse = chatModel.call(new Prompt(List.of(systemMessage, userMessage), options));

            String rawContent = chatResponse.getResult().getOutput().getText();
            log.info("Received raw response from Gemini Vision: {}", rawContent);

            // Clean up backticks or markdown wrappers if the model ignores the MIME option
            if (rawContent != null) {
                rawContent = rawContent.trim();
                if (rawContent.startsWith("```json")) {
                    rawContent = rawContent.substring(7);
                } else if (rawContent.startsWith("```")) {
                    rawContent = rawContent.substring(3);
                }
                if (rawContent.endsWith("```")) {
                    rawContent = rawContent.substring(0, rawContent.length() - 3);
                }
                rawContent = rawContent.trim();
            }

            // Parse and return
            AiReportResponse parsedReport = converter.convert(rawContent);
            return new VisionAnalysisResult(parsedReport, rawContent);

        } catch (Exception e) {
            log.error("Failed to perform stance image analysis with Gemini Vision API", e);
            throw new RuntimeException("AI posture analysis failed. Please verify your stance image and try again.", e);
        }
    }
}
