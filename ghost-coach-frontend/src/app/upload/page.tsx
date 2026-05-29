/* src/app/upload/page.tsx - Stance Photo Upload and AI Analysis */
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { api, getCurrentUser, getAuthToken } from '@/services/api';
import styles from './upload.module.css';

// Type definitions matching the backend SessionResponse DTO
interface CoachingReportData {
  overallScore: number;
  strengths: string[];
  areasToImprove: string[];
  priorityFix: string;
  drillSuggestion: string;
  confidenceLevel: string;
}

interface SessionResponse {
  id: number;
  title: string;
  createdAt: string;
  report: CoachingReportData;
  chats: any[];
}

const MOTIVATIONAL_QUOTES = [
  { text: "You miss 100% of the shots you don’t take.", author: "Wayne Gretzky" },
  { text: "Practice doesn't make perfect. Only perfect practice makes perfect.", author: "Vince Lombardi" },
  { text: "Success is no accident. It is hard work, perseverance, learning, and sacrifice.", author: "Pelé" },
  { text: "I've failed over and over again in my life. And that is why I succeed.", author: "Michael Jordan" },
  { text: "Gold medals aren't really made of gold. They're made of sweat, determination, and guts.", author: "Dan Gable" },
  { text: "It's not about whether you get knocked down; it's about whether you get up.", author: "Vince Lombardi" }
];

export default function UploadPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [user, setUser] = useState<any | null>(null);
  const [uploadState, setUploadState] = useState<'IDLE' | 'PREVIEW' | 'LOADING' | 'REPORT'>('IDLE');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  
  // Loading state rotation
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [loadingStep, setLoadingStep] = useState('Initiating vision engine...');
  
  // Results
  const [sessionResponse, setSessionResponse] = useState<SessionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Optional user context hint to help the AI identify the subject in the image
  const [userContext, setUserContext] = useState('');

  // Authenticate user & load profile
  useEffect(() => {
    const token = getAuthToken();
    const currentUser = getCurrentUser();
    if (!token || !currentUser) {
      router.push('/login');
      return;
    }
    setUser(currentUser);
  }, []);

  // Cycle quotes during loading state
  useEffect(() => {
    let quoteInterval: NodeJS.Timeout;
    let stepInterval: NodeJS.Timeout;

    if (uploadState === 'LOADING') {
      // Rotate quotes
      quoteInterval = setInterval(() => {
        setQuoteIndex((prev) => (prev + 1) % MOTIVATIONAL_QUOTES.length);
      }, 4000);

      // Rotate loading steps for visual immersion
      const steps = [
        'Uploading technique snapshot...',
        'Parsing posture coordinate points...',
        'Scanning joint angles and skeletal form...',
        'Comparing stance against coaching benchmarks...',
        'Generating corrective drills & recommendations...'
      ];
      let stepIdx = 0;
      stepInterval = setInterval(() => {
        if (stepIdx < steps.length) {
          setLoadingStep(steps[stepIdx]);
          stepIdx++;
        }
      }, 3000);
    }

    return () => {
      clearInterval(quoteInterval);
      clearInterval(stepInterval);
    };
  }, [uploadState]);

  // Drag and Drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file: File) => {
    // Validate type
    if (!file.type.startsWith('image/')) {
      setError('Invalid file type. Please upload a JPEG or PNG image.');
      return;
    }
    // Validate size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('File is too large. Maximum size allowed is 5MB.');
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setUploadState('PREVIEW');
    setError(null);
  };

  const handleBoxClick = () => {
    fileInputRef.current?.click();
  };

  const triggerAnalysis = async () => {
    if (!selectedFile) return;

    setUploadState('LOADING');
    setError(null);

    try {
      // POST multipart/form-data to the backend upload endpoint.
      // The JWT is automatically attached by the api.upload() helper.
      const data: SessionResponse = await api.upload('/api/sessions/upload', selectedFile, userContext);
      setSessionResponse(data);
      setUploadState('REPORT');
    } catch (err: any) {
      const errorMessage = err?.response?.data?.message || err?.message || 'Failed to analyze stance image. Please try again.';
      setError(errorMessage);
      setUploadState('IDLE');
    }
  };

  const getScoreCircleClass = (score: number) => {
    if (score >= 8.0) return `${styles.scoreCircle} ${styles.scoreCircleExcellent}`;
    if (score >= 6.0) return `${styles.scoreCircle} ${styles.scoreCircleGood}`;
    return `${styles.scoreCircle} ${styles.scoreCircleWarning}`;
  };

  // Convenience accessor for the current report data (handles both real and mock)
  const report = sessionResponse?.report ?? null;

  const resetUpload = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setSessionResponse(null);
    setUploadState('IDLE');
    setError(null);
    setUserContext('');
  };

  return (
    <div className={styles.container}>
      <div className={styles.titleSection}>
        <h1 className={styles.title}>AI Posture Analysis</h1>
        <p className={styles.subtitle}>
          Upload a clear technique photo to unlock deep mechanical insights
        </p>
      </div>

      {error && <div className={styles.error} style={{ margin: '0 auto', maxWidth: '600px' }}>{error}</div>}

      {/* STATE 1 & 2: Idle Drag-and-Drop or Preview */}
      {(uploadState === 'IDLE' || uploadState === 'PREVIEW') && (
        <div className={styles.uploadSection}>
          {uploadState === 'IDLE' && (
            <div 
              className={`${styles.uploadCard} glass-panel ${dragOver ? styles.uploadCardHovered : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={handleBoxClick}
            >
              <div className={styles.uploadIcon}>📸</div>
              <div className={styles.uploadHeading}>
                <h3>Drag and drop your technique photo here</h3>
                <p style={{ color: 'hsl(var(--foreground-muted))', fontSize: '0.95rem', marginTop: '0.25rem' }}>
                  or click to browse local files
                </p>
              </div>
              <span className={styles.uploadLimits}>
                Supports PNG, JPG, or JPEG (Max 5MB)
              </span>
              <input 
                type="file"
                ref={fileInputRef}
                className={styles.fileInput}
                accept="image/*"
                onChange={handleFileSelect}
              />
            </div>
          )}

          {uploadState === 'PREVIEW' && previewUrl && (
            <div className={styles.previewWrapper}>
              <img src={previewUrl} alt="Stance Preview" className={styles.previewImage} />
            </div>
          )}

          {/* User prompt — shown in both IDLE and PREVIEW, dimmed when IDLE */}
          <div className={`${styles.contextPromptBlock} ${uploadState === 'IDLE' ? styles.dimmedPrompt : ''}`}>
            <div className={styles.contextLabelRow}>
              <label htmlFor="user-context-input" className={styles.contextLabel}>
                📝 Ask a question or add context
                <span className={styles.contextOptional}>(optional)</span>
              </label>
              <span className={`${styles.contextCharCount} ${userContext ? styles.active : ''}`}>
                {userContext.length}/300
              </span>
            </div>
            <textarea
              id="user-context-input"
              className={styles.contextTextarea}
              rows={2}
              placeholder='e.g. "I am the third person in blue jersey" or "analyze my smash return posture"'
              value={userContext}
              onChange={(e) => setUserContext(e.target.value)}
              maxLength={300}
              disabled={uploadState === 'IDLE'}
            />
          </div>

          {uploadState === 'PREVIEW' && (
            <div className={styles.buttonGroup}>
              <button onClick={triggerAnalysis} className={styles.analyzeBtn}>
                ⚡ Run AI Analysis
              </button>
              <button onClick={resetUpload} className={styles.cancelBtn}>
                Change Photo
              </button>
            </div>
          )}
        </div>
      )}

      {/* STATE 3: Loading Page with Quotes */}
      {uploadState === 'LOADING' && (
        <div className={`${styles.loadingContainer} glass-panel neon-glow-primary`}>
          <div className={styles.spinner} />
          <span className={styles.loadingStep}>{loadingStep}</span>
          
          <div className={styles.quoteContainer}>
            <p className={styles.quoteText}>
              "{MOTIVATIONAL_QUOTES[quoteIndex].text}"
            </p>
            <span className={styles.quoteAuthor}>
              — {MOTIVATIONAL_QUOTES[quoteIndex].author}
            </span>
          </div>
        </div>
      )}

      {/* STATE 4: AI Coaching Report Display */}
      {uploadState === 'REPORT' && sessionResponse && report && (
        <div className={`${styles.reportCard} glass-panel neon-glow-secondary`}>
          <div className={styles.reportHeader}>
            <div className={styles.reportTitleInfo}>
              <h2 className={styles.reportHeadline}>{sessionResponse.title}</h2>
              <span className={styles.reportMeta}>
                Confidence Level: <strong>{report.confidenceLevel}</strong>
              </span>
            </div>
            
            <div className={styles.scoreWrapper}>
              <div className={getScoreCircleClass(report.overallScore)}>
                {report.overallScore.toFixed(1)}
              </div>
              <div className={styles.scoreLabel}>
                <span className={styles.scoreText}>Stance Rating</span>
                <span className={styles.scoreValue}>
                  {report.overallScore >= 8.0 ? 'Excellent' : report.overallScore >= 6.0 ? 'Good form' : 'Needs Correction'}
                </span>
              </div>
            </div>
          </div>

          <div className={styles.reportGrid}>
            {/* Strengths Block */}
            <div className={styles.reportBlock}>
              <h3 className={styles.blockTitle}>
                <span style={{ color: 'hsl(var(--success-color))' }}>✓</span> Strengths
              </h3>
              <ul className={styles.list}>
                {report.strengths.map((str, idx) => (
                  <li key={idx} className={`${styles.listItem} ${styles.strengthItem}`}>
                    {str}
                  </li>
                ))}
              </ul>
            </div>

            {/* Improvements Block */}
            <div className={styles.reportBlock}>
              <h3 className={styles.blockTitle}>
                <span style={{ color: 'hsl(var(--warning-color))' }}>⚠</span> Areas to Improve
              </h3>
              <ul className={styles.list}>
                {report.areasToImprove.map((imp, idx) => (
                  <li key={idx} className={`${styles.listItem} ${styles.improveItem}`}>
                    {imp}
                  </li>
                ))}
              </ul>
            </div>

            {/* Priority Fix Panel */}
            <div className={styles.priorityPanel}>
              <span className={`${styles.panelLabel} ${styles.priorityLabel}`}>Priority Fix</span>
              <p className={styles.panelContent}>{report.priorityFix}</p>
            </div>

            {/* Drill Suggestion Panel */}
            <div className={styles.drillPanel}>
              <span className={`${styles.panelLabel} ${styles.drillLabel}`}>Recommended Correction Drill</span>
              <p className={styles.panelContent} style={{ fontWeight: 400, fontSize: '0.95rem' }}>
                {report.drillSuggestion}
              </p>
            </div>
          </div>

          <div className={styles.reportFooter}>
            <button onClick={resetUpload} className={styles.cancelBtn}>
              Upload Another Photo
            </button>
            <button 
              onClick={() => router.push(`/session/${sessionResponse.id}`)} 
              className={styles.goToSessionBtn}
            >
              💬 Open Follow-Up Chat
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
