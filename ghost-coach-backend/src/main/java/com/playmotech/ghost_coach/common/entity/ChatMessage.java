package com.playmotech.ghost_coach.common.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "chat_messages")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatMessage extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "chat_id", nullable = false)
    private Chat chat;

    @Column(name = "sender", nullable = false, length = 20)
    private String sender;

    @Column(name = "message_text", nullable = false, columnDefinition = "TEXT")
    private String messageText;
}
