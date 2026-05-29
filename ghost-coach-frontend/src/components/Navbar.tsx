/* src/components/Navbar.tsx - Premium Navigation Header Component */
'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { getCurrentUser, clearAuthData } from '@/services/api';
import styles from './Navbar.module.css';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<any | null>(null);

  // Sync user state on component mount / pathname change
  useEffect(() => {
    setUser(getCurrentUser());
  }, [pathname]);

  const handleLogout = () => {
    clearAuthData();
    setUser(null);
    router.push('/');
  };

  const getLinkClass = (path: string) => {
    return pathname === path 
      ? `${styles.link} ${styles.activeLink}` 
      : styles.link;
  };

  return (
    <header className={styles.header}>
      <div className={styles.navContainer}>
        <Link href={user ? '/dashboard' : '/'} className={styles.brand}>
          GHOST<span className={styles.brandGhost}>COACH</span>
        </Link>

        <nav className={styles.navLinks}>
          {user ? (
            <>
              <Link href="/dashboard" className={getLinkClass('/dashboard')}>
                Dashboard
              </Link>
              <Link href="/upload" className={getLinkClass('/upload')}>
                Analyze Stance
              </Link>
              <Link href="/compare" className={getLinkClass('/compare')}>
                Compare Sessions
              </Link>
              
              <div className={styles.userProfile}>
                <div className={styles.avatar}>
                  {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'P'}
                </div>
                <div className={styles.userDetails}>
                  <span className={styles.userName}>{user.fullName}</span>
                  <span className={styles.userMeta}>
                    {user.sport} • {user.experienceLevel}
                  </span>
                </div>
              </div>

              <button onClick={handleLogout} className={styles.logoutButton}>
                Log Out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className={styles.loginButton}>
                Log In
              </Link>
              <Link href="/register" className={styles.registerButton}>
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
