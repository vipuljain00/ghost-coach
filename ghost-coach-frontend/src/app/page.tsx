/* src/app/page.tsx - Landing Page Component */
'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getCurrentUser } from '@/services/api';
import styles from './page.module.css';

export default function Home() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const user = getCurrentUser();
    if (user) {
      router.replace('/dashboard');
    } else {
      setCheckingAuth(false);
    }
  }, [router]);

  if (checkingAuth) {
    return (
      <div className={styles.loadingWrapper}>
        <div className={styles.spinner}></div>
        <span className={styles.loadingText}>Initializing Coaching Desk...</span>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <main className={styles.main}>
        {/* Hero Section */}
        <section className={styles.hero}>
          <div className={styles.badge}>Next-Gen Sports Tech</div>
          <h1 className={styles.title}>
            Master Your Technique with <span className={styles.gradientText}>AI Ghost Coach</span>
          </h1>
          <p className={styles.subtitle}>
            Upload a photo of your stance or form. Get instant, visual-AI powered analysis, structured drills, and tailored coaching adjustments customized to your skill level.
          </p>
          <div className={styles.ctaGroup}>
            <Link href="/register" className={styles.primaryCta}>
              Get Started Free
            </Link>
            <Link href="/login" className={styles.secondaryCta}>
              Sign In to Profile
            </Link>
          </div>
        </section>

        {/* Features / Supported Sports */}
        <section className={styles.sportsSection}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Supported Disciplines</h2>
            <p className={styles.sectionSubtitle}>
              Tailored coaching engines built for specific technical postures and game disciplines.
            </p>
          </div>

          <div className={styles.grid}>
            {/* Cricket */}
            <div className={`${styles.card} glass-panel neon-glow-primary`}>
              <div className={styles.cardIcon}>🏏</div>
              <h3 className={styles.cardTitle}>Cricket</h3>
              <p className={styles.cardDesc}>
                Analyze batting stance, elbow alignment, trigger movements, and follow-through postures.
              </p>
            </div>

            {/* Football */}
            <div className={`${styles.card} glass-panel`}>
              <div className={styles.cardIcon}>⚽</div>
              <h3 className={styles.cardTitle}>Football</h3>
              <p className={styles.cardDesc}>
                Fine-tune shooting postures, plant-foot positioning, and body angling for optimal power and accuracy.
              </p>
            </div>

            {/* Basketball */}
            <div className={`${styles.card} glass-panel`}>
              <div className={styles.cardIcon}>🏀</div>
              <h3 className={styles.cardTitle}>Basketball</h3>
              <p className={styles.cardDesc}>
                Improve your shooting pocket, jump shot release alignment, and defensive stance footprint.
              </p>
            </div>

            {/* Badminton */}
            <div className={`${styles.card} glass-panel`}>
              <div className={styles.cardIcon}>🏸</div>
              <h3 className={styles.cardTitle}>Badminton</h3>
              <p className={styles.cardDesc}>
                Evaluate smash posture, court coverage stance, and high-serve wrist prep angles.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerContainer}>
          <span>© 2026 Playmotech. Ghost Coach Confidential.</span>
          <span>Designed for modern athletes & coaches.</span>
        </div>
      </footer>
    </div>
  );
}
