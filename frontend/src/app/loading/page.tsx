"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, User } from "lucide-react";
import Image from 'next/image';
import styles from "./page.module.css";

interface UserData {
  name: string;
  role: string;
}

export default function LoadingPage() {
  const router = useRouter();
  const [progress, setProgress] = useState(0);
  const [user, setUser] = useState<UserData | null>(null);

  useEffect(() => {
    // Simular progresso da barra
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) return 100;
        return prev + Math.random() * 2;
      });
    }, 200);

    const redirectUser = async () => {
      try {
        // Verificar se há usuário logado
        const userData = localStorage.getItem("user");

        if (!userData) {
          router.push("/");
          return;
        }

        const parsedUser = JSON.parse(userData);
        setUser(parsedUser);

        // Simular carregamento de dados adicionais
        await new Promise((resolve) => setTimeout(resolve, 4000));

        // Garantir que chegue a 100%
        setProgress(100);

        setTimeout(() => {
          // Redirecionar baseado na role
          if (parsedUser.role === "admin") {
            router.push("/admin");
          } else {
            router.push("/dashboard");
          }
        }, 500);
      } catch (error) {
        console.error("Erro no redirecionamento:", error);
        router.push("/");
      }
    };

    redirectUser();

    return () => clearInterval(progressInterval);
  }, [router]);

  return (
    <div className={styles.mainBox}>
      <div className={styles.logoBox}>
        <div className={styles.logo}>
          <Image
            src="/logoLuktrans.png"
            alt="Logo Luksoft"
            width={800}
            height={150}
            priority
            className={styles.imageLogo}
          />
        </div>
      </div>
      
      <h1 className={styles.welcome}>
        Bem-vindo(a) {user?.name || "Usuário"}!
      </h1>
      
      <div className={styles.contentBox}>
        <div className={styles.content}>
          <div className={styles.logoContainer}></div>
          
          <div className={styles.bottomSection}>
            <div className={styles.loadingContainer}>
              <Loader2 className={styles.spinner} size={40} />
            </div>
          </div>
        </div>
      </div>
      
      <div className={styles.progressContainer}>
        <div className={styles.progressBar}>
          <div
            className={styles.progressFill}
            style={{ width: `${Math.min(progress, 100)}%` }}
          ></div>
        </div>
        <span className={styles.progressText}>
          {Math.round(Math.min(progress, 100))}%
        </span>
      </div>
      
      <p className={styles.loadingText}>Aguarde um momento...</p>
    </div>
  );
}