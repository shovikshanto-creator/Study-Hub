/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from "react";
import gsap from "gsap";

interface FloatingAssets3DProps {
  currentView: string;
  isFocusMode: boolean;
}

export default function FloatingAssets3D({ currentView, isFocusMode }: FloatingAssets3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const notebookRef = useRef<HTMLDivElement>(null);
  const penRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Check for reduced motion preference
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mediaQuery.matches) return;

    // Mouse interactive target
    let mouseX = 0;
    let mouseY = 0;
    const onMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 40; // max 20px tilt
      mouseY = (e.clientY / window.innerHeight - 0.5) * 40;

      // Magnetic hover micro-adjustments
      gsap.to(notebookRef.current, {
        xAddition: mouseX * 0.5,
        yAddition: mouseY * 0.5,
        rotateYAddition: mouseX * 0.4,
        rotateXAddition: -mouseY * 0.4,
        duration: 0.8,
        ease: "power2.out",
        overwrite: "auto",
        onUpdate: applyCombinedTransforms,
      });

      gsap.to(penRef.current, {
        xAddition: mouseX * 1.2,
        yAddition: mouseY * 1.2,
        rotateYAddition: mouseX * 0.8,
        rotateXAddition: -mouseY * 0.8,
        duration: 0.6,
        ease: "power2.out",
        overwrite: "auto",
        onUpdate: applyCombinedTransforms,
      });
    };

    window.addEventListener("mousemove", onMouseMove);

    // Initial state vars to blend scroll + mouse tilt
    const nbState = {
      x: window.innerWidth > 980 ? 320 : 0,
      y: window.innerWidth > 980 ? -120 : -200,
      z: 0,
      rx: 20,
      ry: -35,
      rz: -5,
      scale: window.innerWidth > 980 ? 1.1 : 0.8,
      opacity: 0.85,
      openAngle: 25, // Book opening angle in degrees

      // Dynamic add-ons from mouse movement
      xAddition: 0,
      yAddition: 0,
      rotateXAddition: 0,
      rotateYAddition: 0,
    };

    const penState = {
      x: window.innerWidth > 980 ? 380 : 0,
      y: window.innerWidth > 980 ? 0 : -80,
      z: 50,
      rx: -45,
      ry: 20,
      rz: -15,
      scale: window.innerWidth > 980 ? 1 : 0.7,
      opacity: 0.85,

      // Dynamic add-ons from mouse movement
      xAddition: 0,
      yAddition: 0,
      rotateXAddition: 0,
      rotateYAddition: 0,
    };

    // Store references in custom properties for the onUpdate callbacks
    if (notebookRef.current) {
      (notebookRef.current as any).xAddition = 0;
      (notebookRef.current as any).yAddition = 0;
      (notebookRef.current as any).rotateXAddition = 0;
      (notebookRef.current as any).rotateYAddition = 0;
    }
    if (penRef.current) {
      (penRef.current as any).xAddition = 0;
      (penRef.current as any).yAddition = 0;
      (penRef.current as any).rotateXAddition = 0;
      (penRef.current as any).rotateYAddition = 0;
    }

    function applyCombinedTransforms() {
      if (notebookRef.current) {
        const nNode = notebookRef.current as any;
        const totalX = nbState.x + (nNode.xAddition || 0);
        const totalY = nbState.y + (nNode.yAddition || 0);
        const totalRx = nbState.rx + (nNode.rotateXAddition || 0);
        const totalRy = nbState.ry + (nNode.rotateYAddition || 0);
        const totalRz = nbState.rz;

        notebookRef.current.style.transform = `translate3d(${totalX}px, ${totalY}px, ${nbState.z}px) rotateX(${totalRx}deg) rotateY(${totalRy}deg) rotateZ(${totalRz}deg) scale(${nbState.scale})`;
        notebookRef.current.style.opacity = String(nbState.opacity);

        // Adjust book cover opening (simulate left cover rotation)
        const leftCover = notebookRef.current.querySelector(".cover-left") as HTMLElement;
        if (leftCover) {
          leftCover.style.transform = `rotateY(${-180 + nbState.openAngle}deg)`;
        }
      }

      if (penRef.current) {
        const pNode = penRef.current as any;
        const totalX = penState.x + (pNode.xAddition || 0);
        const totalY = penState.y + (pNode.yAddition || 0);
        const totalRx = penState.rx + (pNode.rotateXAddition || 0);
        const totalRy = penState.ry + (pNode.rotateYAddition || 0);
        const totalRz = penState.rz;

        penRef.current.style.transform = `translate3d(${totalX}px, ${totalY}px, ${penState.z}px) rotateX(${totalRx}deg) rotateY(${totalRy}deg) rotateZ(${totalRz}deg) scale(${penState.scale})`;
        penRef.current.style.opacity = String(penState.opacity);
      }
    }

    // GSAP Scroll handler mimicking the shoe brands floating products
    const onScroll = () => {
      const scrollY = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? scrollY / docHeight : 0;

      const isMobile = window.innerWidth <= 980;

      // Scene layout transitions based on current scroll position and current view
      if (currentView === "subjects") {
        if (progress === 0) {
          // Resting Home state
          gsap.to(nbState, {
            x: isMobile ? 0 : 340,
            y: isMobile ? -140 : -80,
            rx: 22,
            ry: -38,
            rz: -4,
            scale: isMobile ? 0.75 : 1.15,
            openAngle: 35,
            opacity: 0.85,
            duration: 1.2,
            ease: "power2.out",
            onUpdate: applyCombinedTransforms,
          });

          gsap.to(penState, {
            x: isMobile ? 80 : 380,
            y: isMobile ? -60 : 40,
            rx: -40,
            ry: 15,
            rz: -10,
            scale: isMobile ? 0.7 : 1.05,
            opacity: 0.85,
            duration: 1.2,
            ease: "power2.out",
            onUpdate: applyCombinedTransforms,
          });
        } else {
          // As user scrolls down the Subjects view, close the notebook, spin it C-wise, and move to left rail
          gsap.to(nbState, {
            x: isMobile ? -140 : -420,
            y: isMobile ? 120 : 180,
            rx: 50,
            ry: -15,
            rz: -45,
            scale: isMobile ? 0.5 : 0.75,
            openAngle: 5,
            opacity: 0.4,
            duration: 1.2,
            ease: "power2.out",
            onUpdate: applyCombinedTransforms,
          });

          gsap.to(penState, {
            x: isMobile ? 120 : 460,
            y: isMobile ? 220 : 340,
            rx: 75,
            ry: -45,
            rz: 60,
            scale: isMobile ? 0.45 : 0.65,
            opacity: 0.4,
            duration: 1.2,
            ease: "power2.out",
            onUpdate: applyCombinedTransforms,
          });
        }
      } else if (currentView === "chapters") {
        // Floating slightly behind chapters layout
        gsap.to(nbState, {
          x: isMobile ? 120 : 420,
          y: isMobile ? -200 : -100,
          rx: 15,
          ry: -150,
          rz: 15,
          scale: isMobile ? 0.5 : 0.8,
          openAngle: 180, // fully flat notebook
          opacity: 0.18,
          duration: 1.4,
          ease: "power3.out",
          onUpdate: applyCombinedTransforms,
        });

        gsap.to(penState, {
          x: isMobile ? 40 : 250,
          y: isMobile ? -120 : -50,
          rx: -30,
          ry: 45,
          rz: -90,
          scale: isMobile ? 0.45 : 0.7,
          opacity: 0.25,
          duration: 1.4,
          ease: "power3.out",
          onUpdate: applyCombinedTransforms,
        });
      } else if (currentView === "doc") {
        // Document reader state: float assets back nicely in low opacity to avoid distraction
        gsap.to(nbState, {
          x: isMobile ? -160 : -450,
          y: isMobile ? -250 : -220,
          rx: 10,
          ry: -10,
          rz: -10,
          scale: isMobile ? 0.4 : 0.6,
          openAngle: 90,
          opacity: isFocusMode ? 0.0 : 0.12,
          duration: 1.5,
          ease: "power3.out",
          onUpdate: applyCombinedTransforms,
        });

        gsap.to(penState, {
          x: isMobile ? 160 : 480,
          y: isMobile ? -250 : -220,
          rx: 45,
          ry: -45,
          rz: 45,
          scale: isMobile ? 0.4 : 0.6,
          opacity: isFocusMode ? 0.0 : 0.12,
          duration: 1.5,
          ease: "power3.out",
          onUpdate: applyCombinedTransforms,
        });
      } else if (currentView === "stats") {
        // Stats/Progress: Notebook spins open and displays in background as a stylized data logger
        gsap.to(nbState, {
          x: isMobile ? -50 : -280,
          y: isMobile ? -150 : -50,
          rx: 45,
          ry: -30,
          rz: 5,
          scale: isMobile ? 0.6 : 0.95,
          openAngle: 120,
          opacity: 0.15,
          duration: 1.4,
          ease: "power2.out",
          onUpdate: applyCombinedTransforms,
        });

        gsap.to(penState, {
          x: isMobile ? 100 : 320,
          y: isMobile ? -20 : 120,
          rx: -120,
          ry: 30,
          rz: -45,
          scale: isMobile ? 0.5 : 0.85,
          opacity: 0.25,
          duration: 1.4,
          ease: "power2.out",
          onUpdate: applyCombinedTransforms,
        });
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    // Run once at boot
    onScroll();

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [currentView, isFocusMode]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 pointer-events-none z-10 overflow-hidden"
      style={{ perspective: "1500px" }}
    >
      {/* 3D Notebook Component */}
      <div
        ref={notebookRef}
        className="absolute left-1/2 top-1/2 w-48 h-64 origin-center transition-opacity duration-700"
        style={{
          transformStyle: "preserve-3d",
          marginTop: "-128px",
          marginLeft: "-96px",
          willChange: "transform, opacity",
        }}
      >
        {/* Shadow */}
        <div
          className="absolute inset-0 bg-black/40 blur-xl rounded-lg"
          style={{
            transform: "translateZ(-30px) translateY(40px) rotateX(90deg) scale(0.9)",
            pointerEvents: "none",
          }}
        />

        {/* Back Cover */}
        <div
          className="absolute inset-0 rounded-r-md border border-amber-900/40"
          style={{
            transform: "translateZ(-4px)",
            background: "linear-gradient(135deg, #1C2436, #0B0F19)",
            boxShadow: "inset -2px 0 10px rgba(0,0,0,0.8)",
          }}
        />

        {/* Paper Block (Stack of pages in translateZ thickness) */}
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="absolute inset-y-2 right-1 left-2 bg-neutral-100 border-r border-neutral-300"
            style={{
              transform: `translateZ(${-3 + i * 1}px)`,
              boxShadow: "1px 0 2px rgba(0,0,0,0.1)",
            }}
          />
        ))}

        {/* Lined Page lines (The top active open page) */}
        <div
          className="absolute inset-y-2 right-1.5 left-2 bg-neutral-50 p-4 border-r border-neutral-200 overflow-hidden"
          style={{
            transform: "translateZ(3px)",
          }}
        >
          {/* Lined book details */}
          <div className="w-full h-full opacity-60 flex flex-col gap-3.5">
            <div className="h-[2px] bg-red-300/40 w-full" />
            {[...Array(12)].map((_, idx) => (
              <div key={idx} className="h-[1px] bg-sky-200/50 w-full" />
            ))}
          </div>
        </div>

        {/* Spine */}
        <div
          className="absolute top-0 bottom-0 left-0 w-3 rounded-l-sm"
          style={{
            transform: "rotateY(-90deg) translateZ(1.5px)",
            background: "linear-gradient(90deg, #EDAA45, #161D2E)",
          }}
        />

        {/* Front Cover (Opens dynamically using rotation on its left edge) */}
        <div
          className="cover-left absolute inset-0 rounded-l-md border border-amber-500/30 origin-left"
          style={{
            transformStyle: "preserve-3d",
            background: "linear-gradient(135deg, #1C2436, #0B0F19)",
            boxShadow: "inset 2px 0 8px rgba(255,255,255,0.1), 5px 5px 15px rgba(0,0,0,0.5)",
            transform: "rotateY(-145deg)", // default partially open
            backfaceVisibility: "hidden",
          }}
        >
          {/* Gold embossed badge on notebook front */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-14 h-14 rounded-full border border-amber-500/40 bg-amber-500/10 flex items-center justify-center font-serif text-2xl font-bold text-amber-400 shadow-[0_0_15px_rgba(237,170,69,0.3)]">
              S
            </div>
          </div>
        </div>
      </div>

      {/* 3D Pen Component */}
      <div
        ref={penRef}
        className="absolute left-1/2 top-1/2 w-4 h-48 origin-center transition-opacity duration-700"
        style={{
          transformStyle: "preserve-3d",
          marginTop: "-96px",
          marginLeft: "-8px",
          willChange: "transform, opacity",
        }}
      >
        {/* Pen Shadow */}
        <div
          className="absolute inset-0 bg-black/45 blur-lg rounded-full"
          style={{
            transform: "translateZ(-40px) translateY(30px) scale(0.6)",
            pointerEvents: "none",
          }}
        />

        {/* Cylinder Body (Composed of layered 3D perspectives) */}
        <div
          className="absolute inset-x-0 top-6 bottom-12 rounded-full border border-amber-500/30"
          style={{
            background: "linear-gradient(90deg, #101623, #1C2436, #101623)",
            boxShadow: "inset 0 0 10px rgba(0,0,0,0.6)",
            transform: "translateZ(0px)",
          }}
        />

        {/* Cap (Top section) */}
        <div
          className="absolute inset-x-[-1px] top-0 h-10 rounded-t-md border-b border-amber-500/40"
          style={{
            background: "linear-gradient(90deg, #EDAA45, #F4C777, #EDAA45)",
            transform: "translateZ(1px)",
          }}
        />

        {/* Golden Clip */}
        <div
          className="absolute top-3 left-1/2 -ml-[2px] w-1 h-8 bg-amber-400 rounded-sm"
          style={{
            transform: "translateZ(4px) rotateX(-5deg)",
            boxShadow: "0 2px 4px rgba(0,0,0,0.4)",
          }}
        />

        {/* Shiny metal band */}
        <div
          className="absolute inset-x-[-1px] bottom-11 h-1.5"
          style={{
            background: "linear-gradient(90deg, #EDAA45, #F4C777, #EDAA45)",
            transform: "translateZ(1px)",
          }}
        />

        {/* Nib section (Tapered bottom tip) */}
        <div
          className="absolute inset-x-[1px] bottom-6 h-6"
          style={{
            background: "linear-gradient(90deg, #1C2436, #101623)",
            clipPath: "polygon(0 0, 100% 0, 70% 100%, 30% 100%)",
            transform: "translateZ(1px)",
          }}
        />

        {/* Pen Tip/Nib */}
        <div
          className="absolute bottom-1 left-1/2 -ml-[1.5px] w-[3px] h-5 bg-amber-400"
          style={{
            clipPath: "polygon(50% 100%, 0 0, 100% 0)",
            transform: "translateZ(2px)",
          }}
        />
      </div>
    </div>
  );
}
