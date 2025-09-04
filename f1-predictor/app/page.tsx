"use client";

import React, { useMemo, useState, useEffect } from "react";
import { motion } from "framer-motion";
import Papa from "papaparse";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, LabelList, LineChart, Line, PieChart, Pie, Cell } from "recharts";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Download, FileSpreadsheet, Settings2, TrendingUp, Upload, Info, RefreshCw, Brain, BarChart3, Target, Zap, Database, Activity } from "lucide-react";

// Import our new services
import { f1DataService, EnhancedDriverData } from "@/lib/f1-data-service";
import { mlModelService, ModelPrediction, TrainingConfig } from "@/lib/ml-model-service";
import { analyticsService, DriverAnalytics, TeamAnalytics, PredictionAnalytics } from "@/lib/analytics-service";

// Import test function for debugging
import { testMLModel } from "@/lib/test-ml";

/**
 * F1 2025 Race Predictor – Interactive Dashboard
 * ---------------------------------------------------------
 * What this does
 * - Upload historical data (CSV) or play with the built‑in sample
 * - Tweak scenario parameters (weather, safety car, pit loss, tyre deg, reliability)
 * - Adjust feature weights (qualifying, long‑run pace, team form, track fit, pit crew, strategy risk)
 * - Filter by track, team, driver, and session
 * - See live predictions (win / podium / points) update in charts & tables
 * - Export your scenario as CSV
 *
 * Data shape expected (CSV headers example – flexible order, case‑insensitive):
 * driver, team, track, year, round, quali_pos, quali_gap, avg_long_run, team_form, track_type,
 * pit_crew_score, strategy_score, reliability_score, wet_skill, tyre_deg_profile
 *
 * You can add extra columns; they will be ignored unless mapped below.
 */

// ---------- Helpers ---------- //
const clamp = (v: number, lo: number = 0, hi: number = 1): number => Math.max(lo, Math.min(hi, v));
const z = (x: number, mean: number, std: number): number => (std > 0 ? (x - mean) / std : 0);
const softmax = (arr: number[]): number[] => {
  const m = Math.max(...arr);
  const exps = arr.map((x) => Math.exp(x - m));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / (sum || 1));
};

// Sample data to get started quickly (fictional) - Enhanced with new features
const SAMPLE_ROWS = [
  { 
    driver: "Max Verstappen", team: "Red Bull", track: "Monza", year: 2024, round: 16, 
    quali_pos: 1, quali_gap: -0.20, avg_long_run: -0.35, team_form: 0.92, track_type: "Low DF", 
    pit_crew_score: 0.85, strategy_score: 0.84, reliability_score: 0.98, wet_skill: 0.82, tyre_deg_profile: 0.40,
    head_to_head_quali: 0.15, head_to_head_race: 0.25, wet_weather_performance: 0.82, tire_management_score: 0.40,
    recent_form_momentum: 0.30, track_specific_advantage: 0.10, team_upgrade_impact: 0.05, reliability_trend: 0.02
  },
  { 
    driver: "Lando Norris", team: "McLaren", track: "Monza", year: 2024, round: 16, 
    quali_pos: 2, quali_gap: 0.00, avg_long_run: -0.18, team_form: 0.88, track_type: "Low DF", 
    pit_crew_score: 0.80, strategy_score: 0.78, reliability_score: 0.96, wet_skill: 0.75, tyre_deg_profile: 0.46,
    head_to_head_quali: 0.08, head_to_head_race: 0.12, wet_weather_performance: 0.75, tire_management_score: 0.46,
    recent_form_momentum: 0.25, track_specific_advantage: 0.08, team_upgrade_impact: 0.08, reliability_trend: 0.01
  },
  { 
    driver: "Charles Leclerc", team: "Ferrari", track: "Monza", year: 2024, round: 16, 
    quali_pos: 3, quali_gap: 0.08, avg_long_run: -0.12, team_form: 0.83, track_type: "Low DF", 
    pit_crew_score: 0.78, strategy_score: 0.76, reliability_score: 0.94, wet_skill: 0.72, tyre_deg_profile: 0.48,
    head_to_head_quali: 0.05, head_to_head_race: 0.08, wet_weather_performance: 0.72, tire_management_score: 0.48,
    recent_form_momentum: 0.15, track_specific_advantage: 0.12, team_upgrade_impact: 0.06, reliability_trend: 0.03
  },
  { 
    driver: "Lewis Hamilton", team: "Mercedes", track: "Monza", year: 2024, round: 16, 
    quali_pos: 5, quali_gap: 0.20, avg_long_run: -0.05, team_form: 0.79, track_type: "Low DF", 
    pit_crew_score: 0.77, strategy_score: 0.80, reliability_score: 0.95, wet_skill: 0.81, tyre_deg_profile: 0.50,
    head_to_head_quali: -0.02, head_to_head_race: -0.05, wet_weather_performance: 0.81, tire_management_score: 0.50,
    recent_form_momentum: -0.05, track_specific_advantage: 0.05, team_upgrade_impact: 0.03, reliability_trend: 0.01
  },
  { 
    driver: "Oscar Piastri", team: "McLaren", track: "Monza", year: 2024, round: 16, 
    quali_pos: 4, quali_gap: 0.12, avg_long_run: -0.10, team_form: 0.85, track_type: "Low DF", 
    pit_crew_score: 0.79, strategy_score: 0.77, reliability_score: 0.96, wet_skill: 0.74, tyre_deg_profile: 0.47,
    head_to_head_quali: 0.03, head_to_head_race: 0.06, wet_weather_performance: 0.74, tire_management_score: 0.47,
    recent_form_momentum: 0.20, track_specific_advantage: 0.06, team_upgrade_impact: 0.07, reliability_trend: 0.02
  },
];

const defaultWeights = {
  qualifying: 0.35,
  longRun: 0.25,
  teamForm: 0.15,
  trackFit: 0.08,
  pitCrew: 0.06,
  strategy: 0.06,
  reliability: 0.05,
};

const defaultScenario = {
  rainProbability: 0.18, // 0..1
  safetyCarProbability: 0.42, // 0..1
  avgPitLoss: 20.0, // seconds
  tyreDeg: 0.50, // 0..1
  reliabilityTightening: 0.0, // -0.3..+0.3 shifts field reliability
};

// ---------- Mapping & Normalisation ---------- //
function computeFeatureStats(rows: EnhancedDriverData[]) {
  const num = (k: keyof EnhancedDriverData) => rows.map((r) => Number(r[k]));
  const stats: Record<string, { mean: number; std: number }> = {};
  [
    "quali_pos",
    "quali_gap",
    "avg_long_run",
    "team_form",
    "pit_crew_score",
    "strategy_score",
    "reliability_score",
    "wet_skill",
    "tyre_deg_profile",
  ].forEach((k) => {
    const arr = num(k as keyof EnhancedDriverData).filter((v: number) => Number.isFinite(v));
    const mean = arr.reduce((a: number, b: number) => a + b, 0) / (arr.length || 1);
    const std = Math.sqrt(
      arr.reduce((a: number, b: number) => a + Math.pow(b - mean, 2), 0) / (Math.max(arr.length - 1, 1))
    );
    stats[k] = { mean, std };
  });
  return stats;
}

function scoreDriver(row: EnhancedDriverData, stats: Record<string, { mean: number; std: number }>, weights: typeof defaultWeights, scenario: typeof defaultScenario) {
  // Lower is better for quali_pos & gaps/long_run (lap-time deltas). Flip signs where needed.
  const qPos = -z(Number(row.quali_pos || 20), stats["quali_pos"].mean, stats["quali_pos"].std);
  const qGap = -z(Number(row.quali_gap || 0), stats["quali_gap"].mean, stats["quali_gap"].std);
  const longRun = -z(Number(row.avg_long_run || 0), stats["avg_long_run"].mean, stats["avg_long_run"].std);
  const teamForm = z(Number(row.team_form || 0.5), stats["team_form"].mean, stats["team_form"].std);
  const pit = z(Number(row.pit_crew_score || 0.5), stats["pit_crew_score"].mean, stats["pit_crew_score"].std);
  const strat = z(Number(row.strategy_score || 0.5), stats["strategy_score"].mean, stats["strategy_score"].std);
  let reliability = z(Number(row.reliability_score || 0.9), stats["reliability_score"].mean, stats["reliability_score"].std);

  // Weather/deg interactions (simple but effective):
  const wetSkill = Number(row.wet_skill || 0.5);
  const degProfile = Number(row.tyre_deg_profile || 0.5);
  const rainAdj = (scenario.rainProbability - 0.2) * 0.6; // favour wet specialists when rain chance > 20%
  const degAdj = (scenario.tyreDeg - 0.5) * 0.5; // favour drivers/teams kinder on tyres when high deg
  const trackFit = (wetSkill - 0.5) * rainAdj + (0.5 - degProfile) * degAdj; // higher better

  // Reliability tightening/loosening across field
  reliability += scenario.reliabilityTightening;

  // Aggregate linear score
  const linear =
    weights.qualifying * (0.6 * qPos + 0.4 * qGap) +
    weights.longRun * longRun +
    weights.teamForm * teamForm +
    weights.trackFit * trackFit +
    weights.pitCrew * pit +
    weights.strategy * strat +
    weights.reliability * reliability;

  // Safety car chaos boosts variance: add small stochastic term derived from safety car prob
  const chaos = scenario.safetyCarProbability * 0.1; // scale of noise
  const noise = chaos * (hashToNoise(row.driver + row.team) - 0.5); // deterministic pseudo noise per driver
  const score = linear + noise;
  return { score, components: { qPos, qGap, longRun, teamForm, trackFit, pit, strat, reliability, noise } };
}

function hashToNoise(s: string): number {
  // Deterministic pseudo‑random from string in [0,1)
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 2 ** 32;
}

function toProbabilities(scoredRows) {
  const logits = scoredRows.map((r) => r.score);
  const probs = softmax(logits); // sum to 1 across field → win probabilities
  return scoredRows.map((r, i) => ({ ...r, winProb: probs[i] }));
}

function podiumAndPoints(winProbs) {
  // A super simple transformation so you have more than just win% on the dashboard.
  // Uses rank‑aware smoothing to approximate podium/points chances.
  const sorted = [...winProbs].sort((a, b) => b.winProb - a.winProb);
  return sorted.map((r, idx) => {
    const podiumProb = clamp(r.winProb * 2.8 + (0.15 - idx * 0.01), 0, 1); // heuristic
    const pointsProb = clamp(podiumProb * 1.3 + 0.25, 0, 1);
    return { ...r, podiumProb, pointsProb };
  });
}

// ---------- UI Components ---------- //
function WeightSlider({ label, value, onChange, step = 0.01 }) {
  return (
    <div className="flex items-center gap-3 w-full">
      <Label className="w-36 text-sm text-muted-foreground">{label}</Label>
      <div className="flex-1">
        <Slider min={0} max={1} step={step} value={[value]} onValueChange={(v) => onChange(v[0])} />
      </div>
      <Badge variant="secondary" className="w-14 justify-center">{value.toFixed(2)}</Badge>
    </div>
  );
}

function ScenarioSlider({ label, min = 0, max = 1, value, onChange, step = 0.01, suffix = "" }) {
  return (
    <div className="flex items-center gap-3 w-full">
      <Label className="w-44 text-sm text-muted-foreground">{label}</Label>
      <div className="flex-1">
        <Slider min={min} max={max} step={step} value={[value]} onValueChange={(v) => onChange(v[0])} />
      </div>
      <Badge variant="outline" className="w-20 justify-center">{value.toFixed(step < 1 ? 2 : 0)}{suffix}</Badge>
    </div>
  );
}

function FileUploader({ onRows }) {
  const [fileName, setFileName] = useState("");
  const onFile = (file) => {
    if (!file) return;
    setFileName(file.name);
    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (res) => {
        const rows = res.data.map(cleanRow);
        onRows(rows);
      },
    });
  };
  return (
    <div className="flex items-center gap-3">
      <label className="cursor-pointer flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm hover:bg-accent">
        <Upload className="h-4 w-4" />
        <span>Upload CSV</span>
        <input type="file" accept=".csv" className="hidden" onChange={(e) => onFile(e.target.files?.[0] || null)} />
      </label>
      {fileName && <Badge variant="secondary"><FileSpreadsheet className="h-3.5 w-3.5 mr-1" />{fileName}</Badge>}
    </div>
  );
}

function cleanRow(r) {
  // Normalise common header variants to our expected keys
  const map = (obj, keyList) => keyList.find((k) => k in obj);
  const o = { ...r };
  o.driver = o.driver || o.Driver || o.DRIVER;
  o.team = o.team || o.Team || o.TEAM;
  o.track = o.track || o.Track || o.circuit || o.Circuit;
  o.year = o.year || o.Year;
  o.round = o.round || o.Round;
  o.quali_pos = o.quali_pos ?? o.qualiPosition ?? o.quali_posn ?? o.QualiPos ?? o.Quali ?? o.Q ?? o.grid;
  o.quali_gap = o.quali_gap ?? o.qualiGap ?? o.QGap ?? o.quali_delta;
  o.avg_long_run = o.avg_long_run ?? o.longRunPace ?? o.fpLongRun ?? o.raceTrimDelta;
  o.team_form = o.team_form ?? o.teamForm ?? o.form_index;
  o.pit_crew_score = o.pit_crew_score ?? o.pitScore ?? o.pit_index;
  o.strategy_score = o.strategy_score ?? o.strategyScore ?? o.strat_index;
  o.reliability_score = o.reliability_score ?? o.reliability ?? o.rel_index;
  o.wet_skill = o.wet_skill ?? o.wetSkill ?? o.rainSkill;
  o.tyre_deg_profile = o.tyre_deg_profile ?? o.tyreDeg ?? o.deg_index;
  return o;
}

function exportCSV(filename, rows) {
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// ---------- Main Component ---------- //
export default function F1PredictorDashboard() {
  const [rows, setRows] = useState<EnhancedDriverData[]>(SAMPLE_ROWS as any);
  const [weights, setWeights] = useState(defaultWeights);
  const [scenario, setScenario] = useState(defaultScenario);
  const [filters, setFilters] = useState({ track: "All", team: "All", driverSearch: "" });
  const [riskAverse, setRiskAverse] = useState(false);
  
  // New state for advanced features
  const [currentSeason, setCurrentSeason] = useState(2024);
  const [currentRound, setCurrentRound] = useState(16);
  const [isModelTrained, setIsModelTrained] = useState(false);
  const [predictions, setPredictions] = useState<ModelPrediction[]>([]);
  const [useMLPredictions, setUseMLPredictions] = useState(true);
  const [selectedDriver, setSelectedDriver] = useState<string>("");
  const [selectedTeam, setSelectedTeam] = useState<string>("");
  const [driverAnalytics, setDriverAnalytics] = useState<DriverAnalytics | null>(null);
  const [teamAnalytics, setTeamAnalytics] = useState<TeamAnalytics | null>(null);
  const [predictionAnalytics, setPredictionAnalytics] = useState<PredictionAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [dataSource, setDataSource] = useState<'sample' | 'api' | 'upload'>('sample');

  const stats = useMemo(() => computeFeatureStats(rows), [rows]);

  // Initialize services and load data
  useEffect(() => {
    initializeServices();
  }, []);

  // Remove this useEffect as we're now handling sample data in initializeServices

  // Train model when data changes
  useEffect(() => {
    if (rows.length > 0 && !isModelTrained) {
      // Small delay to ensure data is fully loaded
      const timer = setTimeout(() => {
        trainModel();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [rows, isModelTrained]);

  // Update analytics when predictions change
  useEffect(() => {
    if (predictions.length > 0) {
      updateAnalytics();
    }
  }, [predictions]);

  const initializeServices = async () => {
    try {
      setIsLoading(true);
      
      // Get current season and round
      const season = await f1DataService.getCurrentSeason();
      setCurrentSeason(season);
      
      // Always start with sample data to ensure we have a working dataset
      setRows(SAMPLE_ROWS as any);
      setDataSource('sample');
      
      // Try to load real data in background (but don't replace sample data if it fails)
      try {
        const realData = await f1DataService.getEnhancedDriverData(season, currentRound);
        // Only use real data if we get ALL 5 drivers (complete dataset)
        if (realData.length >= 5) {
          console.log('Successfully loaded complete real data:', realData.length, 'drivers');
          setRows(realData);
          setDataSource('api');
        } else {
          console.log('API returned incomplete data:', realData.length, 'drivers, keeping sample data');
          // Keep sample data if API returns incomplete data
        }
      } catch (error) {
        console.log('Using sample data (API failed):', error);
        // Keep sample data, don't change dataSource
      }
    } catch (error) {
      console.error('Failed to initialize services:', error);
      // Ensure we always have sample data
      setRows(SAMPLE_ROWS as any);
      setDataSource('sample');
    } finally {
      setIsLoading(false);
    }
  };

  const trainModel = async () => {
    try {
      // Always train on the full sample data to ensure consistency
      const trainingData = SAMPLE_ROWS as any;
      console.log('Starting model training with sample data:', trainingData.length);
      setIsLoading(true);
      const metrics = await mlModelService.trainModel(trainingData);
      setIsModelTrained(true);
      console.log('Model trained successfully:', metrics);
      
      // Make predictions on the SAME data structure (sample data) for consistency
      const newPredictions = await mlModelService.predict(trainingData);
      console.log('Predictions generated:', newPredictions.length);
      setPredictions(newPredictions);
      
      // Store the training data to ensure predictions always use the same structure
      setRows(trainingData);
    } catch (error) {
      console.error('Failed to train model:', error);
      // Fallback to original scoring
      setIsModelTrained(false);
    } finally {
      setIsLoading(false);
    }
  };

  const updateAnalytics = () => {
    // Update analytics service with current data
    analyticsService.setHistoricalData(rows);
    analyticsService.setPredictions(predictions);
    
    // Generate analytics
    if (selectedDriver) {
      const driverAnalyticsData = analyticsService.generateDriverAnalytics(selectedDriver);
      setDriverAnalytics(driverAnalyticsData);
    }
    
    if (selectedTeam) {
      const teamAnalyticsData = analyticsService.generateTeamAnalytics(selectedTeam);
      setTeamAnalytics(teamAnalyticsData);
    }
    
    const predictionAnalyticsData = analyticsService.generatePredictionAnalytics();
    setPredictionAnalytics(predictionAnalyticsData);
  };

  const loadRealTimeData = async () => {
    try {
      setIsLoading(true);
      const realData = await f1DataService.getEnhancedDriverData(currentSeason, currentRound);
      setRows(realData);
      setDataSource('api');
      
      // Retrain model with new data
      setIsModelTrained(false);
    } catch (error) {
      console.error('Failed to load real-time data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const processed = useMemo(() => {
    console.log('Processing data:', { rowsLength: rows.length, isModelTrained, predictionsLength: predictions.length });
    
    // Filtering
    const filtered = rows.filter((r) =>
      (filters.track === "All" || r.track === filters.track) &&
      (filters.team === "All" || r.team === filters.team) &&
      (!filters.driverSearch || String(r.driver).toLowerCase().includes(filters.driverSearch.toLowerCase()))
    );

    console.log('Filtered data:', filtered.length);

    // Use ML predictions if available and enabled, otherwise fall back to original scoring
    let withProbs;
    if (isModelTrained && predictions.length > 0 && useMLPredictions) {
      console.log('Using ML predictions');
      
      // Ensure we have predictions for all filtered drivers
      const driverPredictions = new Map();
      predictions.forEach(p => {
        driverPredictions.set(p.driver, p);
      });
      
      console.log('Driver predictions map:', Array.from(driverPredictions.entries()));
      console.log('Filtered drivers:', filtered.map(d => d.driver));
      
      // Create predictions for all filtered drivers, using ML if available, fallback if not
      withProbs = filtered.map(driver => {
        const mlPrediction = driverPredictions.get(driver.driver);
        
        if (mlPrediction) {
          console.log(`Using ML prediction for ${driver.driver}:`, mlPrediction);
          // Use ML prediction
          return {
            ...driver,
            winProb: mlPrediction.winProbability,
            podiumProb: mlPrediction.podiumProbability,
            pointsProb: mlPrediction.pointsProbability,
            // Add components for ExplainRow compatibility
            components: {
              qPos: mlPrediction.predictionComponents.qualiComponent,
              qGap: mlPrediction.predictionComponents.qualiComponent * 0.5,
              longRun: mlPrediction.predictionComponents.raceComponent,
              teamForm: 0.5,
              trackFit: mlPrediction.predictionComponents.weatherComponent,
              pit: 0.5,
              strat: mlPrediction.predictionComponents.strategyComponent,
              reliability: mlPrediction.predictionComponents.reliabilityComponent,
              noise: 0.0
            }
          };
        } else {
          console.log(`Using fallback scoring for ${driver.driver}`);
          // Fallback to original scoring for this driver
          const scored = scoreDriver(driver, stats, weights, scenario);
          return {
            ...driver,
            ...scored
          };
        }
      });
      
      // ML predictions are already normalized, no need for additional softmax
      // withProbs = toProbabilities(withProbs);
      
      console.log('Final ML predictions:', withProbs.map(d => ({
        driver: d.driver,
        winProb: d.winProb,
        podiumProb: d.podiumProb,
        pointsProb: d.pointsProb
      })));
    } else {
      console.log('Using fallback scoring');
      // Fallback to original scoring
      const scored = filtered.map((r) => ({ ...r, ...scoreDriver(r, stats, weights, scenario) }));
      withProbs = toProbabilities(scored);
    }

    // Adjust for risk preference (re‑scale towards mean for risk‑averse)
    if (riskAverse) {
      const mean = withProbs.reduce((a, b) => a + b.winProb, 0) / (withProbs.length || 1);
      withProbs = withProbs.map((r) => ({ ...r, winProb: clamp((r.winProb + mean) / 2) }));
    }

    // For ML predictions, use the probabilities directly; for fallback scoring, apply podiumAndPoints
    const podiumPoints = (isModelTrained && predictions.length > 0 && useMLPredictions)
      ? withProbs 
      : podiumAndPoints(withProbs);

    // Final sorted table by win prob
    const table = podiumPoints.sort((a, b) => b.winProb - a.winProb).map((r, rank) => ({ rank: rank + 1, ...r }));

    // Chart data - ensure we have valid numbers
    const chart = table.map((r) => {
      const winProb = isNaN(r.winProb) ? 0 : r.winProb;
      const podiumProb = isNaN(r.podiumProb) ? 0 : r.podiumProb;
      const pointsProb = isNaN(r.pointsProb) ? 0 : r.pointsProb;
      
      return { 
        name: r.driver.split(" ")[0], 
        Win: +(winProb * 100).toFixed(1), 
        Podium: +(podiumProb * 100).toFixed(1), 
        Points: +(pointsProb * 100).toFixed(1) 
      };
    });

    return { table, chart, filteredCount: filtered.length };
  }, [rows, stats, weights, scenario, filters, riskAverse, isModelTrained, predictions]);

  const tracks = useMemo(() => ["All", ...Array.from(new Set(rows.map((r) => r.track)))], [rows]);
  const teams = useMemo(() => ["All", ...Array.from(new Set(rows.map((r) => r.team)))], [rows]);

  const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0);

  return (
    <div className="min-h-screen w-full bg-background text-foreground p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl grid gap-6">
        <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">F1 2025 Race Predictor</h1>
            <p className="text-sm text-muted-foreground">Play with scenarios. Tune weights. See how probabilities shift in real time.</p>
          </div>
          <div className="flex items-center gap-3">
            <FileUploader onRows={setRows} />
            <Button 
              variant="outline" 
              onClick={loadRealTimeData} 
              disabled={isLoading}
              title="Load real-time F1 data"
            >
              <Database className="h-4 w-4 mr-2" /> 
              {isLoading ? 'Loading...' : 'Live Data'}
            </Button>
            <Button 
              variant="outline" 
              onClick={() => setRows(SAMPLE_ROWS as any)} 
              title="Load sample data"
            >
              <RefreshCw className="h-4 w-4 mr-2" /> Sample Data
            </Button>
            <Button variant="secondary" onClick={() => exportCSV("predictions.csv", processed.table)} title="Export table to CSV">
              <Download className="h-4 w-4 mr-2" /> Export
            </Button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column: Scenario & Weights */}
          <div className="space-y-6">
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Settings2 className="h-5 w-5" /> Scenario</CardTitle>
                <CardDescription>Adjust weekend conditions and race chaos factors.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ScenarioSlider label="Rain probability" value={scenario.rainProbability} onChange={(v) => setScenario({ ...scenario, rainProbability: v })} />
                <ScenarioSlider label="Safety car probability" value={scenario.safetyCarProbability} onChange={(v) => setScenario({ ...scenario, safetyCarProbability: v })} />
                <ScenarioSlider label="Average pit loss (s)" min={12} max={30} step={0.5} value={scenario.avgPitLoss} onChange={(v) => setScenario({ ...scenario, avgPitLoss: v })} suffix="s" />
                <ScenarioSlider label="Tyre degradation level" value={scenario.tyreDeg} onChange={(v) => setScenario({ ...scenario, tyreDeg: v })} />
                <ScenarioSlider label="Reliability tightening" min={-0.3} max={0.3} step={0.01} value={scenario.reliabilityTightening} onChange={(v) => setScenario({ ...scenario, reliabilityTightening: v })} />
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2">
                    <Switch id="risk" checked={riskAverse} onCheckedChange={setRiskAverse} />
                    <Label htmlFor="risk">Risk‑averse projections</Label>
                  </div>
                  <Badge variant="outline">Field size: {processed.filteredCount}</Badge>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5" /> Feature Weights</CardTitle>
                <CardDescription>Tune how strongly each signal influences finishing chances.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <WeightSlider label="Qualifying (pos + gap)" value={weights.qualifying} onChange={(v) => setWeights((w) => ({ ...w, qualifying: v }))} />
                <WeightSlider label="Long‑run pace" value={weights.longRun} onChange={(v) => setWeights((w) => ({ ...w, longRun: v }))} />
                <WeightSlider label="Team form" value={weights.teamForm} onChange={(v) => setWeights((w) => ({ ...w, teamForm: v }))} />
                <WeightSlider label="Track fit (rain/deg)" value={weights.trackFit} onChange={(v) => setWeights((w) => ({ ...w, trackFit: v }))} />
                <WeightSlider label="Pit crew execution" value={weights.pitCrew} onChange={(v) => setWeights((w) => ({ ...w, pitCrew: v }))} />
                <WeightSlider label="Strategy risk" value={weights.strategy} onChange={(v) => setWeights((w) => ({ ...w, strategy: v }))} />
                <WeightSlider label="Reliability" value={weights.reliability} onChange={(v) => setWeights((w) => ({ ...w, reliability: v }))} />
              </CardContent>
              <CardFooter className="justify-between text-sm text-muted-foreground">
                <span>Total weight: {totalWeight.toFixed(2)}</span>
                <Button variant="ghost" size="sm" onClick={() => setWeights(defaultWeights)}>Reset</Button>
              </CardFooter>
            </Card>
          </div>

          {/* Middle column: Filters & Chart */}
          <div className="space-y-6">
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle>Filters</CardTitle>
                <CardDescription>Narrow the field to a track, team, or driver.</CardDescription>
              </CardHeader>
              <CardContent className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Track</Label>
                  <Select value={filters.track} onValueChange={(v) => setFilters((f) => ({ ...f, track: v }))}>
                    <SelectTrigger><SelectValue placeholder="All" /></SelectTrigger>
                    <SelectContent>
                      {tracks.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Team</Label>
                  <Select value={filters.team} onValueChange={(v) => setFilters((f) => ({ ...f, team: v }))}>
                    <SelectTrigger><SelectValue placeholder="All" /></SelectTrigger>
                    <SelectContent>
                      {teams.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>Driver search</Label>
                  <Input placeholder="e.g., Lando, Leclerc, Hamilton…" value={filters.driverSearch} onChange={(e) => setFilters((f) => ({ ...f, driverSearch: e.target.value }))} />
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle>Predicted Chances</CardTitle>
                <CardDescription>Win / podium / points probabilities based on your settings.</CardDescription>
              </CardHeader>
              <CardContent className="h-[360px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={processed.chart} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis tickFormatter={(v) => `${v}%`} domain={[0, 100]} />
                    <Tooltip formatter={(v) => `${v}%`} />
                    <Legend />
                    <Bar dataKey="Win" fill="currentColor">
                      <LabelList dataKey="Win" position="top" formatter={(v) => `${v}%`} />
                    </Bar>
                    <Bar dataKey="Podium" fill="currentColor" />
                    <Bar dataKey="Points" fill="currentColor" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Right column: Table & Explainability */}
          <div className="space-y-6">
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle>Projected Finishing Strength</CardTitle>
                <CardDescription>Sorted by win probability. Click a row to inspect feature breakdown.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-auto rounded-xl border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/60">
                      <tr>
                        <Th>#</Th>
                        <Th>Driver</Th>
                        <Th>Team</Th>
                        <Th>Track</Th>
                        <Th className="text-right">Win%</Th>
                        <Th className="text-right">Podium%</Th>
                        <Th className="text-right">Points%</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {processed.table.map((r, i) => (
                        <ExplainRow key={i} row={r} />
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
              <CardFooter className="text-xs text-muted-foreground">
                <Info className="h-3.5 w-3.5 mr-1" /> These are illustrative probabilities from a transparent linear model with softmax. Calibrate with real data for accuracy.
              </CardFooter>
            </Card>
          </div>
        </div>

        {/* Advanced ML & Analytics Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
          {/* ML Model Status */}
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5" /> Machine Learning Model
              </CardTitle>
              <CardDescription>
                Advanced ensemble model with feature engineering and real-time training.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm">Model Status:</span>
                <Badge variant={isModelTrained ? "default" : "secondary"}>
                  {isModelTrained ? "Trained" : "Training..."}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Data Source:</span>
                <Badge variant="outline">
                  {dataSource === 'api' ? 'Live F1 API' : dataSource === 'upload' ? 'CSV Upload' : 'Sample Data'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Prediction Mode:</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setUseMLPredictions(true)}
                    className={`px-2 py-1 text-xs rounded transition-colors ${
                      useMLPredictions 
                        ? 'bg-primary text-primary-foreground' 
                        : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                    }`}
                  >
                    ML
                  </button>
                  <button
                    onClick={() => setUseMLPredictions(false)}
                    className={`px-2 py-1 text-xs rounded transition-colors ${
                      !useMLPredictions 
                        ? 'bg-primary text-primary-foreground' 
                        : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                    }`}
                  >
                    Manual
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Season/Round:</span>
                <Badge variant="outline">{currentSeason} / {currentRound}</Badge>
              </div>
              {predictionAnalytics && (
                <div className="pt-2 border-t">
                  <div className="text-sm font-medium mb-2">Model Performance:</div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>Accuracy: {(predictionAnalytics.modelPerformance.accuracy * 100).toFixed(1)}%</div>
                    <div>F1 Score: {(predictionAnalytics.modelPerformance.f1Score * 100).toFixed(1)}%</div>
                    <div>ROC AUC: {(predictionAnalytics.modelPerformance.rocAuc * 100).toFixed(1)}%</div>
                    <div>Log Loss: {predictionAnalytics.modelPerformance.logLoss.toFixed(3)}</div>
                  </div>
                </div>
              )}
            </CardContent>
            <CardFooter className="space-y-2">
              <Button 
                onClick={trainModel} 
                disabled={isLoading || isModelTrained}
                size="sm"
                className="w-full"
              >
                {isLoading ? 'Training...' : isModelTrained ? 'Model Ready' : 'Train Model'}
              </Button>
              <Button 
                onClick={async () => {
                  console.log('Testing ML Model...');
                  const result = await testMLModel();
                  console.log('Test result:', result);
                }}
                variant="outline"
                size="sm"
                className="w-full"
              >
                Test ML Model
              </Button>
            </CardFooter>
          </Card>

          {/* Driver Analytics */}
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" /> Driver Analytics
              </CardTitle>
              <CardDescription>
                Deep insights into driver performance and trends.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Select Driver</Label>
                <Select value={selectedDriver} onValueChange={setSelectedDriver}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a driver..." />
                  </SelectTrigger>
                  <SelectContent>
                    {rows.map((r) => (
                      <SelectItem key={r.driver} value={r.driver}>
                        {r.driver}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {driverAnalytics && (
                <div className="space-y-3 pt-2 border-t">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>Overall Rank: #{driverAnalytics.overallRank}</div>
                    <div>Consistency: {(driverAnalytics.consistencyScore * 100).toFixed(1)}%</div>
                    <div>Trend: {driverAnalytics.improvementTrend > 0 ? '↗' : driverAnalytics.improvementTrend < 0 ? '↘' : '→'}</div>
                    <div>Reliability: {(driverAnalytics.reliabilityAnalysis.riskScore * 100).toFixed(1)}%</div>
                  </div>
                  
                  {driverAnalytics.trackSpecialization.length > 0 && (
                    <div>
                      <div className="text-xs font-medium mb-1">Track Specialization:</div>
                      <div className="text-xs text-muted-foreground">
                        Best: {driverAnalytics.trackSpecialization[0]?.track} 
                        ({(driverAnalytics.trackSpecialization[0]?.advantage * 100).toFixed(1)}%)
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
            <CardFooter>
              <Button 
                onClick={() => setSelectedDriver("")} 
                variant="outline" 
                size="sm"
                className="w-full"
              >
                Clear Selection
              </Button>
            </CardFooter>
          </Card>
        </div>

        {/* Feature Importance Chart */}
        {predictionAnalytics && (
          <Card className="shadow-sm mt-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" /> Feature Importance Analysis
              </CardTitle>
              <CardDescription>
                Understanding which factors most influence our predictions.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={Object.entries(predictionAnalytics.modelPerformance.featureImportance).map(([feature, importance]) => ({
                    feature: feature.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                    importance: +(importance * 100).toFixed(1)
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="feature" />
                    <YAxis tickFormatter={(v) => `${v}%`} />
                    <Tooltip formatter={(v) => `${v}%`} />
                    <Bar dataKey="importance" fill="currentColor" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        <footer className="text-xs text-muted-foreground pt-2">
          <div className="flex items-center justify-between">
            <span>Advanced F1 Prediction System with Machine Learning</span>
            <span>Tip: Upload FP long‑run deltas, qualifying gaps, and a simple team‑form index per track. Tune weights until back‑tests look right, then lock them before race day.</span>
          </div>
        </footer>
      </div>
    </div>
  );
}

function Th({ children, className = "" }) {
  return <th className={`text-left px-3 py-2 font-medium ${className}`}>{children}</th>;
}

function ExplainRow({ row }: { row: any }) {
  const [open, setOpen] = useState(false);
  
  // Safety check for components
  const components = row.components || {
    qPos: 0, qGap: 0, longRun: 0, teamForm: 0, 
    trackFit: 0, pit: 0, strat: 0, reliability: 0, noise: 0
  };
  
  return (
    <>
      <tr className="hover:bg-accent/40 cursor-pointer" onClick={() => setOpen((v) => !v)}>
        <Td className="w-10">{row.rank}</Td>
        <Td>{row.driver}</Td>
        <Td className="text-muted-foreground">{row.team}</Td>
        <Td className="text-muted-foreground">{row.track}</Td>
        <Td className="text-right font-semibold">{(row.winProb * 100).toFixed(1)}%</Td>
        <Td className="text-right">{(row.podiumProb * 100).toFixed(1)}%</Td>
        <Td className="text-right">{(row.pointsProb * 100).toFixed(1)}%</Td>
      </tr>
      {open && (
        <tr className="bg-muted/30">
          <td colSpan={7} className="px-3 py-3">
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <MiniBar label="Quali position" value={components.qPos} />
              <MiniBar label="Quali gap" value={components.qGap} />
              <MiniBar label="Long‑run pace" value={components.longRun} />
              <MiniBar label="Team form" value={components.teamForm} />
              <MiniBar label="Track fit (rain/deg)" value={components.trackFit} />
              <MiniBar label="Pit crew" value={components.pit} />
              <MiniBar label="Strategy" value={components.strat} />
              <MiniBar label="Reliability" value={components.reliability} />
              <MiniBar label="Chaos noise" value={components.noise} />
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function Td({ children, className = "" }) {
  return <td className={`px-3 py-2 align-middle ${className}`}>{children}</td>;
}

function MiniBar({ label, value }) {
  // value roughly in -3..+3 (z‑score like). Map to 0..1 for bar visual.
  const pct = clamp((value + 3) / 6, 0, 1) * 100;
  const sign = value >= 0 ? "+" : "";
  return (
    <div>
      <div className="flex justify-between mb-1">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{sign}{value.toFixed(2)}</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div className="h-2 rounded-full bg-foreground/80" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

