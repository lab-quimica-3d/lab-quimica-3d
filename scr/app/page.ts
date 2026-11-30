"use client";

import React, { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import { Flame, Droplets, RotateCcw, Sparkles, Activity, FlaskConical } from "lucide-react";
import type { LabState } from "@/components/Lab3D";

// Carrega o 3D apenas no navegador do cliente
const Lab3D = dynamic(() => import("@/components/Lab3D"), { ssr: false });

interface Reagent {
  id: string;
  formula: string;
  name: string;
  color: string;
  badgeColor: string;
  type: "water" | "acid" | "base" | "indicator" | "sodium";
}

const REAGENTS: Reagent[] = [
  { id: "h2o", formula: "H₂O", name: "Água Destilada", color: "#bae6fd", badgeColor: "bg-sky-500", type: "water" },
  { id: "fenol", formula: "C₂₀H₁₄O₄", name: "Fenolftaleína", color: "#f8fafc", badgeColor: "bg-slate-400", type: "indicator" },
  { id: "naoh", formula: "NaOH", name: "Hidróxido de Sódio", color: "#e0f2fe", badgeColor: "bg-indigo-500", type: "base" },
  { id: "hcl", formula: "HCl", name: "Ácido Clorídrico", color: "#fef08a", badgeColor: "bg-amber-500", type: "acid" },
  { id: "na", formula: "Na (s)", name: "Sódio Metálico", color: "#f97316", badgeColor: "bg-rose-600", type: "sodium" },
];

export default function Home() {
  const [selectedReagent, setSelectedReagent] = useState<Reagent>(REAGENTS[0]);
  const [dropTrigger, setDropTrigger] = useState(0);
  const [isShaking, setIsShaking] = useState(false);

  // Composição interna acumulada no béquer
  const [composition, setComposition] = useState({
    water: 0,
    acid: 0,
    base: 0,
    hasIndicator: false,
    hasSodium: false,
  });

  const [lab, setLab] = useState<LabState>({
    volume: 0,
    color: "#bae6fd",
    ph: 7.0,
    temp: 25,
    burnerOn: false,
    isBubbling: false,
    isSmoking: false,
    isExploding: false,
    shakeIntensity: 0,
  });

  const [tutorMessage, setTutorMessage] = useState(
    "Bem-vindo ao Laboratório! Selecione um reagente abaixo e toque na Pipeta para gotejar no béquer. Experimente misturar Água + Fenolftaleína + NaOH!"
  );

  // Efeito de aquecimento pelo Bico de Bunsen
  useEffect(() => {
    const timer = setInterval(() => {
      setLab((prev) => {
        let nextTemp = prev.temp;
        if (prev.burnerOn && prev.volume > 0) {
          nextTemp = Math.min(100, prev.temp + 2);
        } else if (!prev.burnerOn && prev.temp > 25) {
          nextTemp = Math.max(25, prev.temp - 1);
        }
        return {
          ...prev,
          temp: nextTemp,
          isBubbling: nextTemp >= 85 && prev.volume > 0,
        };
      });
    }, 800);
    return () => clearInterval(timer);
  }, []);

  // Recalcula propriedades químicas sempre que a composição muda
  const evaluateChemistry = useCallback(
    (comp: typeof composition, currentTemp: number, burnerOn: boolean) => {
      const totalDrops = comp.water + comp.acid + comp.base + (comp.hasIndicator ? 1 : 0) + (comp.hasSodium ? 1 : 0);
      const newVolume = Math.min(250, totalDrops * 15);

      // Cálculo simplificado de pH
      let newPh = 7.0;
      const balance = comp.base - comp.acid;
      if (balance > 0) newPh = Math.min(14, 7 + balance * 1.8);
      if (balance < 0) newPh = Math.max(1, 7 + balance * 1.8);

      // Cor da solução (Titulação real com Fenolftaleína!)
      let newColor = "#bae6fd"; // Água transparente azulada
      if (comp.hasIndicator && newPh >= 8.2) {
        newColor = "#ec4899"; // Rosa choque característico da fenolftaleína em meio básico!
      } else if (comp.hasIndicator && newPh < 8.2) {
        newColor = "#e2e8f0"; // Incolor em meio ácido/neutro
      }

      // Reação violenta: Sódio metálico + Água
      const explosion = comp.hasSodium && comp.water > 0;
      const smoking = explosion || (comp.acid > 0 && comp.base > 0 && Math.abs(comp.acid - comp.base) <= 1);

      if (explosion && typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([200, 100, 300]); // Vibra o celular!
      }

      setLab({
        volume: newVolume,
        color: explosion ? "#f97316" : newColor,
        ph: Number(newPh.toFixed(1)),
        temp: explosion ? 98 : smoking ? Math.max(currentTemp, 48) : currentTemp,
        burnerOn,
        isBubbling: explosion || currentTemp >= 85,
        isSmoking: smoking,
        isExploding: explosion,
        shakeIntensity: explosion ? 1 : 0,
      });

      // Feedback inteligente do Tutor IA
      if (explosion) {
        setTutorMessage(
          "⚠️ PERIGO! Sódio metálico (Na) reage violentamente com água liberando gás Hidrogênio (H₂) e muito calor, causando ignição!"
        );
      } else if (comp.hasIndicator && newPh >= 8.2) {
        setTutorMessage(
          "✨ Ótima observação! A Fenolftaleína ficou rosa porque o meio está básico (pH > 8,2). Tente pingar Ácido Clorídrico (HCl) para neutralizar!"
        );
      } else if (comp.hasIndicator && comp.base > 0 && newPh < 8.2) {
        setTutorMessage(
          "🧪 Ponto de viragem atingido! O ácido neutralizou a base, tornando a fenolftaleína incolor novamente."
        );
      } else if (comp.acid > 0 && comp.water === 0 && comp.base === 0) {
        setTutorMessage(
          "💡 Dica de segurança: Em laboratório real, sempre adicione o ácido lentamente sobre a água, nunca a água sobre o ácido concentrado."
        );
      }
    },
    []
  );

  // Função de pingar 1 gota
  const handleAddDrop = () => {
    if (lab.volume >= 250) {
      setTutorMessage("O béquer está cheio (250 ml)! Limpe a bancada para iniciar um novo experimento.");
      return;
    }

    setDropTrigger((prev) => prev + 1);

    const nextComp = { ...composition };
    if (selectedReagent.type === "water") nextComp.water += 1;
    if (selectedReagent.type === "acid") nextComp.acid += 1;
    if (selectedReagent.type === "base") nextComp.base += 1;
    if (selectedReagent.type === "indicator") nextComp.hasIndicator = true;
    if (selectedReagent.type === "sodium") nextComp.hasSodium = true;

    setComposition(nextComp);
    evaluateChemistry(nextComp, lab.temp, lab.burnerOn);
  };

  // Função de agitar o frasco
  const triggerShake = useCallback(() => {
    setIsShaking(true);
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(40);
    }
    setTimeout(() => setIsShaking(false), 600);
  }, []);

  // Sensor de Acelerômetro do Smartphone (Balançar o celular agita o béquer!)
  useEffect(() => {
    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity;
      if (!acc) return;
      const totalForce = Math.abs(acc.x || 0) + Math.abs(acc.y || 0) + Math.abs(acc.z || 0);
      if (totalForce > 28) {
        triggerShake();
      }
    };

    window.addEventListener("devicemotion", handleMotion);
    return () => window.removeEventListener("devicemotion", handleMotion);
  }, [triggerShake]);

  // Limpar bancada
  const handleReset = () => {
    setComposition({ water: 0, acid: 0, base: 0, hasIndicator: false, hasSodium: false });
    setLab({
      volume: 0,
      color: "#bae6fd",
      ph: 7.0,
      temp: 25,
      burnerOn: false,
      isBubbling: false,
      isSmoking: false,
      isExploding: false,
      shakeIntensity: 0,
    });
    setTutorMessage("Bancada limpa e vidrarias esterilizadas. Pronto para o próximo experimento!");
  };

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-slate-950 text-white font-sans">
      {/* Tela 3D em Tela Cheia */}
      <div className="absolute inset-0 z-0">
        <Lab3D
          lab={lab}
          activeReagentColor={selectedReagent.color}
          dropTrigger={dropTrigger}
          isShaking={isShaking}
        />
      </div>

      {/* HUD Superior: Telemetria da Bancada */}
      <header className="relative z-10 flex items-center justify-between px-4 pt-4 pointer-events-none">
        <div className="flex items-center gap-2 bg-slate-900/85 backdrop-blur-md border border-slate-700/80 px-3 py-2 rounded-xl shadow-lg">
          <FlaskConical className="w-5 h-5 text-cyan-400" />
          <div>
            <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">LabQuímica 3D</p>
            <p className="text-xs font-bold text-white">Bancada Piloto</p>
          </div>
        </div>

        {/* Medidores em Tempo Real */}
        <div className="flex gap-2 bg-slate-900/85 backdrop-blur-md border border-slate-700/80 px-3 py-2 rounded-xl shadow-lg text-center">
          <div className="px-1.5">
            <span className="block text-[10px] text-slate-400">VOL</span>
            <span className="text-xs font-bold text-cyan-300">{lab.volume}ml</span>
          </div>
          <div className="w-px bg-slate-700" />
          <div className="px-1.5">
            <span className="block text-[10px] text-slate-400">pH</span>
            <span
              className={`text-xs font-bold ${
                lab.ph < 6.5 ? "text-amber-400" : lab.ph > 7.5 ? "text-pink-400" : "text-emerald-400"
              }`}
            >
              {lab.ph}
            </span>
          </div>
          <div className="w-px bg-slate-700" />
          <div className="px-1.5">
            <span className="block text-[10px] text-slate-400">TEMP</span>
            <span className={`text-xs font-bold ${lab.temp > 60 ? "text-rose-400" : "text-slate-200"}`}>
              {lab.temp}°C
            </span>
          </div>
        </div>
      </header>

      {/* Balão do Tutor IA */}
      <div className="relative z-10 mx-4 mt-3 pointer-events-none">
        <div
          className={`flex items-start gap-2.5 p-3 rounded-xl backdrop-blur-md border shadow-lg transition-colors ${
            lab.isExploding
              ? "bg-rose-950/90 border-rose-500 text-rose-100"
              : "bg-slate-900/80 border-cyan-500/40 text-slate-100"
          }`}
        >
          <Sparkles className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
          <p className="text-xs leading-relaxed">{tutorMessage}</p>
        </div>
      </div>

      {/* Controles Inferiores (Ações + Estante de Reagentes) */}
      <footer className="absolute bottom-0 inset-x-0 z-10 p-4 bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent">
        {/* Botões de Manipulação */}
        <div className="flex items-center justify-center gap-2.5 mb-3">
          <button
            onClick={handleAddDrop}
            className="flex-1 max-w-[160px] flex items-center justify-center gap-2 bg-cyan-600 hover:bg-cyan-500 active:scale-95 text-white font-bold py-3 px-4 rounded-xl shadow-lg shadow-cyan-950/50 transition"
          >
            <Droplets className="w-4 h-4" />
            <span className="text-xs">Pingar Gota</span>
          </button>

          <button
            onClick={() => setLab((prev) => ({ ...prev, burnerOn: !prev.burnerOn }))}
            className={`flex items-center justify-center gap-1.5 py-3 px-3.5 rounded-xl font-bold text-xs border transition active:scale-95 ${
              lab.burnerOn
                ? "bg-amber-500/20 border-amber-400 text-amber-300"
                : "bg-slate-800/90 border-slate-700 text-slate-300"
            }`}
          >
            <Flame className="w-4 h-4" />
            <span>Bunsen</span>
          </button>

          <button
            onClick={triggerShake}
            className="flex items-center justify-center gap-1.5 py-3 px-3.5 rounded-xl font-bold text-xs bg-slate-800/90 border border-slate-700 text-slate-300 active:scale-95 transition"
          >
            <Activity className="w-4 h-4" />
            <span>Agitar</span>
          </button>

          <button
            onClick={handleReset}
            aria-label="Limpar Bancada"
            className="flex items-center justify-center p-3 rounded-xl bg-slate-800/90 border border-slate-700 text-slate-300 hover:text-rose-400 active:scale-95 transition"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Estante de Reagentes */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {REAGENTS.map((reagent) => {
            const isSelected = selectedReagent.id === reagent.id;
            return (
              <button
                key={reagent.id}
                onClick={() => setSelectedReagent(reagent)}
                className={`flex-shrink-0 flex flex-col items-start p-2.5 rounded-xl border transition min-w-[105px] ${
                  isSelected
                    ? "bg-slate-800 border-cyan-400 shadow-md shadow-cyan-950/60"
                    : "bg-slate-900/80 border-slate-800 opacity-80"
                }`}
              >
                <div className="flex items-center gap-1.5 mb-1">
                  <span className={`w-2.5 h-2.5 rounded-full ${reagent.badgeColor}`} />
                  <span className="text-xs font-extrabold text-white">{reagent.formula}</span>
                </div>
                <span className="text-[10px] text-slate-400 truncate w-full text-left">{reagent.name}</span>
              </button>
            );
          })}
        </div>
      </footer>
    </main>
  );
}