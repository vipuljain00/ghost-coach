/* src/app/dashboard/page.tsx - Player Dashboard & Session History */
'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, getCurrentUser, getAuthToken } from '@/services/api';
import styles from './dashboard.module.css';

// A small component that fetches protected images with the JWT Authorization header
// and renders them via a blob URL. Falls back gracefully if the fetch fails.
function AuthImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    let objectUrl: string | null = null;
    // If it looks like a direct URL (mock / Unsplash) just use it directly
    if (src.startsWith('https://') || src.startsWith('blob:')) {
      setBlobUrl(src);
      return;
    }
    const token = getAuthToken();
    fetch(src, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      .then((res) => (res.ok ? res.blob() : Promise.reject()))
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);
      })
      .catch(() => {
        /* image not available – render nothing */
      });
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  if (!blobUrl) return <div style={{ fontSize: '2rem' }}>🏃</div>;
  return <img src={blobUrl} alt={alt} className={className} />;
}

// Flat shape used locally in the dashboard (mapped from backend's SessionResponse DTO)
interface Session {
  id: number;
  title: string;
  overallScore: number;
  priorityFix: string;
  confidenceLevel: string;
  createdAt: string;
  imageUrl?: string;
}

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const hasFetchedRef = React.useRef(false);

  // Authenticate user & load profile
  useEffect(() => {
    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;

    const token = getAuthToken();
    const currentUser = getCurrentUser();

    if (!token || !currentUser) {
      router.push('/login');
      return;
    }

    setUser(currentUser);
    fetchSessionHistory(currentUser);
  }, []);

  const fetchSessionHistory = async (currentUser: any) => {
    try {
      setLoading(true);
      const data = await api.get('/api/sessions');
      const sessionsList = Array.isArray(data) ? data : (data && Array.isArray(data.content) ? data.content : null);
      if (sessionsList) {
        // Map nested SessionResponse DTO to a flat Session shape for display
        const mapped: Session[] = sessionsList.map((s: any) => ({
          id: s.id,
          title: s.title,
          overallScore: s.report?.overallScore ?? 0,
          priorityFix: s.report?.priorityFix ?? '',
          confidenceLevel: s.report?.confidenceLevel ?? 'Low',
          createdAt: s.createdAt,
          // Serve image directly from the backend binary endpoint
          imageUrl: `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/api/sessions/${s.id}/image`,
        }));
        setSessions(mapped);
      } else {
        throw new Error('Invalid sessions format');
      }
    } catch (error) {
      console.log('Failed to fetch from backend API. Swapping to context-aware mock history.');
      setIsDemoMode(true);
      generateMockSessions(currentUser.sport);
    } finally {
      setLoading(false);
    }
  };

  // Generate mock session history matching the user's specific sport
  const generateMockSessions = (sport: string) => {
    const now = new Date();

    // Custom mock templates per sport
    const mockTemplates: Record<string, Omit<Session, 'id' | 'createdAt' | 'title'>[]> = {
      Cricket: [
        {
          overallScore: 8.5,
          priorityFix: 'Slightly lean forward more during the drive to keep the ball grounded.',
          confidenceLevel: 'High',
          imageUrl: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=500&auto=format&fit=crop&q=60'
        },
        {
          overallScore: 6.0,
          priorityFix: 'Your backlift is pointing too wide towards gully. Align it straight over the stumps.',
          confidenceLevel: 'Medium',
          imageUrl: 'https://images.unsplash.com/photo-1624526267942-ab0ff8a3e972?w=500&auto=format&fit=crop&q=60'
        }
      ],
      Football: [
        {
          overallScore: 9.0,
          priorityFix: 'Excellent shooting lock, but maintain chest posture over the ball to prevent ballooning.',
          confidenceLevel: 'High',
          imageUrl: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=500&auto=format&fit=crop&q=60'
        },
        {
          overallScore: 5.5,
          priorityFix: 'Your plant foot is placed too far behind the ball, leading to weak under-powered lift.',
          confidenceLevel: 'High',
          imageUrl: 'https://images.unsplash.com/photo-1543351611-58f69d7c1781?w=500&auto=format&fit=crop&q=60'
        }
      ],
      Basketball: [
        {
          overallScore: 7.8,
          priorityFix: 'Your elbow is flaring slightly outward on release. Tuck it in line with the rim.',
          confidenceLevel: 'High',
          imageUrl: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=500&auto=format&fit=crop&q=60'
        },
        {
          overallScore: 6.2,
          priorityFix: 'Your landing foot placement is unbalanced. Square your shoulders to the basket.',
          confidenceLevel: 'Medium',
          imageUrl: 'https://images.unsplash.com/photo-1519766304817-4f37bda74a27?w=500&auto=format&fit=crop&q=60'
        }
      ],
      Badminton: [
        {
          overallScore: 8.0,
          priorityFix: 'Good smash extension, but hit the shuttle slightly further in front of your body.',
          confidenceLevel: 'High',
          imageUrl: 'https://images.unsplash.com/photo-1521537634581-0dced2fee2ef?w=500&auto=format&fit=crop&q=60'
        },
        {
          overallScore: 5.0,
          priorityFix: 'Wrist is too stiff on the high-serve prep. Relax the grip to allow whip action.',
          confidenceLevel: 'Low',
          imageUrl: 'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=500&auto=format&fit=crop&q=60'
        }
      ]
    };

    const templates = mockTemplates[sport] || mockTemplates['Cricket'];

    const formattedMock: Session[] = templates.map((tmpl, idx) => {
      const pastDate = new Date(now.getTime() - idx * 2 * 24 * 60 * 60 * 1000); // 2 days gap
      return {
        id: idx + 1,
        title: `${sport} Technique Analysis`,
        ...tmpl,
        createdAt: pastDate.toISOString()
      };
    });

    setSessions(formattedMock);
  };

  // Helper styles based on score value
  const getScoreBadgeClass = (score: number) => {
    if (score >= 8.0) return `${styles.scoreBadge} ${styles.scoreExcellent}`;
    if (score >= 6.0) return `${styles.scoreBadge} ${styles.scoreGood}`;
    return `${styles.scoreBadge} ${styles.scoreWarning}`;
  };

  const getConfidenceClass = (level: string) => {
    switch (level.toLowerCase()) {
      case 'high': return `${styles.confidenceBadge} ${styles.confidenceHigh}`;
      case 'medium': return `${styles.confidenceBadge} ${styles.confidenceMedium}`;
      default: return `${styles.confidenceBadge} ${styles.confidenceLow}`;
    }
  };

  // Compute session stats for dashboard header cards
  const totalUploads = sessions.length;
  const avgScore = totalUploads > 0
    ? (sessions.reduce((acc, s) => acc + s.overallScore, 0) / totalUploads).toFixed(1)
    : 'N/A';
  const confidencePercent = totalUploads > 0
    ? Math.round((sessions.filter(s => s.confidenceLevel.toLowerCase() === 'high').length / totalUploads) * 100)
    : 0;

  if (loading) {
    return (
      <div className={styles.container}>
        <div style={{ textAlign: 'center', padding: '5rem' }}>
          <h2 style={{ marginBottom: '1rem' }}>Loading Dashboard...</h2>
          <div className="shimmer" style={{ height: '4px', width: '200px', background: 'var(--border-color)', margin: '0 auto', overflow: 'hidden', position: 'relative' }}>
            <div style={{ height: '100%', width: '50%', background: 'hsl(var(--primary-color))', position: 'absolute', animation: 'shimmer 1.5s infinite linear' }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Profile Welcome Header */}
      {user && (
        <section className={`${styles.profileHeader} glass-panel neon-glow-primary`}>
          <div className={styles.profileInfo}>
            <div className={styles.profileAvatar}>
              {user.fullName.charAt(0).toUpperCase()}
            </div>
            <div className={styles.profileText}>
              <h1 className={styles.profileName}>Welcome Back, {user.fullName}</h1>
              <div className={styles.profileDetails}>
                <span>Sport: <strong>{user.sport}</strong></span>
                <span>Role: <strong>{user.position}</strong></span>
                <span>Experience: <strong>{user.experienceLevel}</strong></span>
                <span>Age: <strong>{user.age}</strong></span>
              </div>
            </div>
          </div>
          <Link href="/upload" className={styles.actionButton}>
            <span>🚀</span> Analyze Stance
          </Link>
        </section>
      )}

      {/* Demo Notification */}
      {isDemoMode && (
        <div className="glass-panel" style={{ padding: '0.75rem 1.5rem', borderColor: 'rgba(var(--secondary-rgb), 0.3)', background: 'rgba(var(--secondary-rgb), 0.05)', borderRadius: 'var(--radius-sm)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.85rem', color: 'hsl(var(--secondary-color))', fontWeight: 600 }}>
            💡 Demo Mode: Active (Connected to local workspace storage because the Spring Boot backend could not be reached on http://localhost:8080)
          </span>
          <button onClick={() => fetchSessionHistory(user)} style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer', textDecoration: 'underline', fontSize: '0.85rem', fontWeight: 600 }}>
            Retry Connection
          </button>
        </div>
      )}

      {/* Stats Cards Section */}
      <section className={styles.statsGrid}>
        <div className={`${styles.statCard} glass-panel`}>
          <span className={styles.statTitle}>Total Uploads</span>
          <span className={styles.statValue}>{totalUploads}</span>
          <span className={styles.statDesc}>Session stance scans submitted</span>
        </div>
        <div className={`${styles.statCard} glass-panel`}>
          <span className={styles.statTitle}>Average Score</span>
          <span className={`${styles.statValue} ${styles.statScore}`}>{avgScore} / 10</span>
          <span className={styles.statDesc}>Technique metric aggregated</span>
        </div>
        <div className={`${styles.statCard} glass-panel`}>
          <span className={styles.statTitle}>High Confidence Rate</span>
          <span className={styles.statValue}>{confidencePercent}%</span>
          <span className={styles.statDesc}>Analysis confidence indicator</span>
        </div>
      </section>

      {/* Session History Title */}
      <section>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Coaching History & Sessions</h2>
          {sessions.length > 1 && (
            <Link href="/compare" style={{ fontSize: '0.9rem', color: 'hsl(var(--secondary-color))', fontWeight: 600 }}>
              Compare Stances ➜
            </Link>
          )}
        </div>

        {sessions.length === 0 ? (
          <div className={`${styles.emptyState} glass-panel`}>
            <div className={styles.emptyIcon}>📷</div>
            <h3 className={styles.emptyTitle}>No stance uploads yet</h3>
            <p className={styles.emptyDesc}>
              Upload your first stance or technique photo to receive detailed, AI-powered sports feedback and structured drills!
            </p>
            <Link href="/upload" className={styles.actionButton}>
              Upload Stance Photo
            </Link>
          </div>
        ) : (
          <div className={styles.historyGrid}>
            {sessions.map((session) => (
              <div key={session.id} className={styles.historyCard}>
                <div className={styles.cardHeader}>
                  {session.imageUrl ? (
                    <AuthImage src={session.imageUrl} alt={`Session ${session.id} stance`} className={styles.thumbnail} />
                  ) : (
                    <div style={{ fontSize: '2rem' }}>🏃</div>
                  )}
                  <div className={getScoreBadgeClass(session.overallScore)}>
                    {session.overallScore.toFixed(1)}
                  </div>
                </div>

                <div className={styles.cardBody}>
                  <span className={styles.sessionDate}>
                    {new Date(session.createdAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>

                  {session.title && (
                    <p style={{ fontSize: '0.85rem', fontWeight: 600, color: 'hsl(var(--foreground-muted))', margin: '0.35rem 0 0' }}>
                      {session.title}
                    </p>
                  )}

                  <div className={styles.priorityFixSection}>
                    <span className={styles.priorityFixLabel}>Priority Correction</span>
                    <p className={styles.priorityFixText}>{session.priorityFix}</p>
                  </div>
                </div>

                <div className={styles.cardFooter}>
                  <span className={getConfidenceClass(session.confidenceLevel)}>
                    {session.confidenceLevel} Confidence
                  </span>
                  <Link href={`/session/${session.id}`} className={styles.viewReportLink}>
                    Expand Report
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
