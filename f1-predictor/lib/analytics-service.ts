import { EnhancedDriverData } from './f1-data-service';
import { ModelPrediction, ModelMetrics } from './ml-model-service';

// Analytics Types
export interface DriverAnalytics {
  driver: string;
  team: string;
  overallRank: number;
  consistencyScore: number;
  improvementTrend: number;
  trackSpecialization: TrackSpecialization[];
  headToHeadRecord: HeadToHeadRecord[];
  performanceBreakdown: PerformanceBreakdown;
  reliabilityAnalysis: ReliabilityAnalysis;
  strategyEffectiveness: StrategyEffectiveness;
}

export interface TrackSpecialization {
  track: string;
  performance: number;
  advantage: number;
  races: number;
}

export interface HeadToHeadRecord {
  opponent: string;
  qualiWins: number;
  qualiLosses: number;
  raceWins: number;
  raceLosses: number;
  totalRaces: number;
  advantage: number;
}

export interface PerformanceBreakdown {
  qualifying: {
    averagePosition: number;
    polePositions: number;
    q3Appearances: number;
    consistency: number;
  };
  race: {
    averageFinish: number;
    podiums: number;
    points: number;
    pace: number;
  };
  wetWeather: {
    performance: number;
    races: number;
    advantage: number;
  };
  tireManagement: {
    averageStintLength: number;
    pitStopEfficiency: number;
    degradationHandling: number;
  };
}

export interface ReliabilityAnalysis {
  dnfRate: number;
  mechanicalIssues: number;
  driverErrors: number;
  trend: 'improving' | 'stable' | 'declining';
  riskScore: number;
}

export interface StrategyEffectiveness {
  averagePitStops: number;
  strategySuccess: number;
  adaptationScore: number;
  teamCoordination: number;
}

export interface TeamAnalytics {
  team: string;
  overallRank: number;
  developmentTrend: number;
  driverPairing: DriverPairingAnalysis;
  technicalAdvantage: TechnicalAdvantage;
  seasonProgress: SeasonProgress;
}

export interface DriverPairingAnalysis {
  driver1: string;
  driver2: string;
  qualiAdvantage: number;
  raceAdvantage: number;
  complementarySkills: number;
  teamDynamic: number;
}

export interface TechnicalAdvantage {
  qualifying: number;
  racePace: number;
  tireManagement: number;
  reliability: number;
  development: number;
}

export interface SeasonProgress {
  startPerformance: number;
  currentPerformance: number;
  improvement: number;
  upgradeImpact: number[];
  reliabilityTrend: number[];
}

export interface PredictionAnalytics {
  modelPerformance: ModelMetrics;
  predictionAccuracy: PredictionAccuracy;
  confidenceAnalysis: ConfidenceAnalysis;
  featureInsights: FeatureInsights;
}

export interface PredictionAccuracy {
  overall: number;
  byPosition: Record<string, number>;
  byTrack: Record<string, number>;
  byConditions: Record<string, number>;
  trend: 'improving' | 'stable' | 'declining';
}

export interface ConfidenceAnalysis {
  averageConfidence: number;
  confidenceAccuracy: number;
  lowConfidencePredictions: number;
  highConfidencePredictions: number;
}

export interface FeatureInsights {
  mostImportant: string[];
  leastImportant: string[];
  correlations: Record<string, Record<string, number>>;
  interactions: FeatureInteraction[];
}

export interface FeatureInteraction {
  feature1: string;
  feature2: string;
  interactionStrength: number;
  impact: 'positive' | 'negative' | 'neutral';
}

// Advanced Analytics Service
export class AnalyticsService {
  private historicalData: EnhancedDriverData[] = [];
  private predictions: ModelPrediction[] = [];
  private modelMetrics: ModelMetrics | null = null;

  constructor() {
    console.log('Analytics Service initialized');
  }

  // Data Management
  setHistoricalData(data: EnhancedDriverData[]): void {
    this.historicalData = data;
  }

  setPredictions(predictions: ModelPrediction[]): void {
    this.predictions = predictions;
  }

  setModelMetrics(metrics: ModelMetrics): void {
    this.modelMetrics = metrics;
  }

  // Driver Analytics
  generateDriverAnalytics(driverName: string): DriverAnalytics | null {
    const driverData = this.historicalData.filter(d => d.driver === driverName);
    if (driverData.length === 0) return null;

    const prediction = this.predictions.find(p => p.driver === driverName);
    
    return {
      driver: driverName,
      team: driverData[0].team,
      overallRank: this.calculateOverallRank(driverName),
      consistencyScore: this.calculateConsistencyScore(driverData),
      improvementTrend: this.calculateImprovementTrend(driverData),
      trackSpecialization: this.analyzeTrackSpecialization(driverData),
      headToHeadRecord: this.analyzeHeadToHeadRecord(driverName, driverData),
      performanceBreakdown: this.analyzePerformanceBreakdown(driverData),
      reliabilityAnalysis: this.analyzeReliability(driverData),
      strategyEffectiveness: this.analyzeStrategyEffectiveness(driverData)
    };
  }

  private calculateOverallRank(driverName: string): number {
    const driverPrediction = this.predictions.find(p => p.driver === driverName);
    if (!driverPrediction) return 0;

    const sortedPredictions = [...this.predictions].sort((a, b) => b.winProbability - a.winProbability);
    return sortedPredictions.findIndex(p => p.driver === driverName) + 1;
  }

  private calculateConsistencyScore(driverData: EnhancedDriverData[]): number {
    if (driverData.length < 2) return 0.5;

    const qualiPositions = driverData.map(d => d.quali_pos);
    const racePaces = driverData.map(d => d.avg_long_run);
    
    const qualiStdDev = this.calculateStandardDeviation(qualiPositions);
    const paceStdDev = this.calculateStandardDeviation(racePaces);
    
    // Lower standard deviation = higher consistency
    const qualiConsistency = Math.max(0, 1 - qualiStdDev / 10);
    const paceConsistency = Math.max(0, 1 - Math.abs(paceStdDev) / 2);
    
    return (qualiConsistency * 0.6 + paceConsistency * 0.4);
  }

  private calculateImprovementTrend(driverData: EnhancedDriverData[]): number {
    if (driverData.length < 3) return 0;

    const sortedData = driverData.sort((a, b) => a.round - b.round);
    const recentPerformance = sortedData.slice(-3).reduce((sum, d) => sum + d.team_form, 0) / 3;
    const earlierPerformance = sortedData.slice(0, 3).reduce((sum, d) => sum + d.team_form, 0) / 3;
    
    return recentPerformance - earlierPerformance;
  }

  private analyzeTrackSpecialization(driverData: EnhancedDriverData[]): TrackSpecialization[] {
    const trackGroups = this.groupByTrack(driverData);
    const specializations: TrackSpecialization[] = [];

    for (const [track, data] of trackGroups) {
      const avgPerformance = data.reduce((sum, d) => sum + d.team_form, 0) / data.length;
      const overallAvg = this.historicalData.reduce((sum, d) => sum + d.team_form, 0) / this.historicalData.length;
      const advantage = avgPerformance - overallAvg;

      specializations.push({
        track,
        performance: avgPerformance,
        advantage,
        races: data.length
      });
    }

    return specializations.sort((a, b) => b.advantage - a.advantage);
  }

  private analyzeHeadToHeadRecord(driverName: string, driverData: EnhancedDriverData[]): HeadToHeadRecord[] {
    const records: HeadToHeadRecord[] = [];
    const allDrivers = [...new Set(this.historicalData.map(d => d.driver))];
    
    for (const opponent of allDrivers) {
      if (opponent === driverName) continue;
      
      const headToHeadData = this.historicalData.filter(d => 
        (d.driver === driverName || d.driver === opponent) && 
        d.track === driverData[0].track
      );
      
      if (headToHeadData.length === 0) continue;
      
      const driverRaces = headToHeadData.filter(d => d.driver === driverName);
      const opponentRaces = headToHeadData.filter(d => d.driver === opponent);
      
      if (driverRaces.length === 0 || opponentRaces.length === 0) continue;
      
      const qualiWins = driverRaces.filter(d => 
        opponentRaces.some(o => d.quali_pos < o.quali_pos)
      ).length;
      
      const raceWins = driverRaces.filter(d => 
        opponentRaces.some(o => d.quali_pos < o.quali_pos) // Simplified - would need actual race results
      ).length;
      
      const totalRaces = Math.min(driverRaces.length, opponentRaces.length);
      const advantage = (qualiWins + raceWins) / (totalRaces * 2) - 0.5;
      
      records.push({
        opponent,
        qualiWins,
        qualiLosses: totalRaces - qualiWins,
        raceWins,
        raceLosses: totalRaces - raceWins,
        totalRaces,
        advantage
      });
    }
    
    return records.sort((a, b) => b.advantage - a.advantage);
  }

  private analyzePerformanceBreakdown(driverData: EnhancedDriverData[]): PerformanceBreakdown {
    const qualiPositions = driverData.map(d => d.quali_pos);
    const racePaces = driverData.map(d => d.avg_long_run);
    const wetSkills = driverData.map(d => d.wet_skill);
    const tireProfiles = driverData.map(d => d.tyre_deg_profile);
    
    return {
      qualifying: {
        averagePosition: this.calculateMean(qualiPositions),
        polePositions: qualiPositions.filter(p => p === 1).length,
        q3Appearances: qualiPositions.filter(p => p <= 10).length,
        consistency: 1 - this.calculateStandardDeviation(qualiPositions) / 10
      },
      race: {
        averageFinish: this.calculateMean(qualiPositions), // Simplified - would need actual race results
        podiums: 0, // Would need actual race results
        points: 0, // Would need actual race results
        pace: 1 - this.calculateMean(racePaces.map(Math.abs))
      },
      wetWeather: {
        performance: this.calculateMean(wetSkills),
        races: driverData.length,
        advantage: this.calculateMean(wetSkills) - 0.5
      },
      tireManagement: {
        averageStintLength: this.calculateMean(tireProfiles),
        pitStopEfficiency: this.calculateMean(driverData.map(d => d.pit_crew_score)),
        degradationHandling: this.calculateMean(tireProfiles)
      }
    };
  }

  private analyzeReliability(driverData: EnhancedDriverData[]): ReliabilityAnalysis {
    const reliabilityScores = driverData.map(d => d.reliability_score);
    const reliabilityTrends = driverData.map(d => d.reliability_trend);
    
    const avgReliability = this.calculateMean(reliabilityScores);
    const trend = this.calculateMean(reliabilityTrends);
    
    let trendDirection: 'improving' | 'stable' | 'declining';
    if (trend > 0.05) trendDirection = 'improving';
    else if (trend < -0.05) trendDirection = 'declining';
    else trendDirection = 'stable';
    
    return {
      dnfRate: 1 - avgReliability,
      mechanicalIssues: 1 - avgReliability,
      driverErrors: 0.1, // Would need actual data
      trend: trendDirection,
      riskScore: 1 - avgReliability
    };
  }

  private analyzeStrategyEffectiveness(driverData: EnhancedDriverData[]): StrategyEffectiveness {
    const strategyScores = driverData.map(d => d.strategy_score);
    const pitCrewScores = driverData.map(d => d.pit_crew_score);
    const teamForms = driverData.map(d => d.team_form);
    
    return {
      averagePitStops: 2.5, // Would need actual pit stop data
      strategySuccess: this.calculateMean(strategyScores),
      adaptationScore: this.calculateMean(strategyScores),
      teamCoordination: this.calculateMean(pitCrewScores) * this.calculateMean(teamForms)
    };
  }

  // Team Analytics
  generateTeamAnalytics(teamName: string): TeamAnalytics | null {
    const teamData = this.historicalData.filter(d => d.team === teamName);
    if (teamData.length === 0) return null;
    
    const teamDrivers = [...new Set(teamData.map(d => d.driver))];
    
    return {
      team: teamName,
      overallRank: this.calculateTeamRank(teamName),
      developmentTrend: this.calculateTeamDevelopmentTrend(teamData),
      driverPairing: this.analyzeDriverPairing(teamDrivers, teamData),
      technicalAdvantage: this.analyzeTechnicalAdvantage(teamData),
      seasonProgress: this.analyzeSeasonProgress(teamData)
    };
  }

  private calculateTeamRank(teamName: string): number {
    const teamPredictions = this.predictions.filter(p => p.team === teamName);
    if (teamPredictions.length === 0) return 0;
    
    const avgTeamWinProb = teamPredictions.reduce((sum, p) => sum + p.winProbability, 0) / teamPredictions.length;
    
    const allTeams = [...new Set(this.predictions.map(p => p.team))];
    const teamAverages = allTeams.map(team => {
      const teamPreds = this.predictions.filter(p => p.team === team);
      return {
        team,
        avg: teamPreds.reduce((sum, p) => sum + p.winProbability, 0) / teamPreds.length
      };
    });
    
    const sortedTeams = teamAverages.sort((a, b) => b.avg - a.avg);
    return sortedTeams.findIndex(t => t.team === teamName) + 1;
  }

  private calculateTeamDevelopmentTrend(teamData: EnhancedDriverData[]): number {
    if (teamData.length < 3) return 0;
    
    const sortedData = teamData.sort((a, b) => a.round - b.round);
    const recentForm = sortedData.slice(-3).reduce((sum, d) => sum + d.team_form, 0) / 3;
    const earlierForm = sortedData.slice(0, 3).reduce((sum, d) => sum + d.team_form, 0) / 3;
    
    return recentForm - earlierForm;
  }

  private analyzeDriverPairing(drivers: string[], teamData: EnhancedDriverData[]): DriverPairingAnalysis {
    if (drivers.length < 2) {
      return {
        driver1: drivers[0] || '',
        driver2: '',
        qualiAdvantage: 0,
        raceAdvantage: 0,
        complementarySkills: 0,
        teamDynamic: 0
      };
    }
    
    const driver1Data = teamData.filter(d => d.driver === drivers[0]);
    const driver2Data = teamData.filter(d => d.driver === drivers[1]);
    
    if (driver1Data.length === 0 || driver2Data.length === 0) {
      return {
        driver1: drivers[0],
        driver2: drivers[1],
        qualiAdvantage: 0,
        raceAdvantage: 0,
        complementarySkills: 0,
        teamDynamic: 0
      };
    }
    
    const driver1Avg = this.calculateMean(driver1Data.map(d => d.quali_pos));
    const driver2Avg = this.calculateMean(driver2Data.map(d => d.quali_pos));
    
    const qualiAdvantage = driver2Avg - driver1Avg; // Positive = driver1 advantage
    
    return {
      driver1: drivers[0],
      driver2: drivers[1],
      qualiAdvantage,
      raceAdvantage: qualiAdvantage, // Simplified
      complementarySkills: this.calculateComplementarySkills(driver1Data, driver2Data),
      teamDynamic: this.calculateTeamDynamic(driver1Data, driver2Data)
    };
  }

  private calculateComplementarySkills(driver1Data: EnhancedDriverData[], driver2Data: EnhancedDriverData[]): number {
    const driver1WetSkill = this.calculateMean(driver1Data.map(d => d.wet_skill));
    const driver2WetSkill = this.calculateMean(driver2Data.map(d => d.wet_skill));
    
    const driver1TireManagement = this.calculateMean(driver1Data.map(d => d.tyre_deg_profile));
    const driver2TireManagement = this.calculateMean(driver2Data.map(d => d.tyre_deg_profile));
    
    // Complementary skills: different strengths
    const wetSkillDiff = Math.abs(driver1WetSkill - driver2WetSkill);
    const tireDiff = Math.abs(driver1TireManagement - driver2TireManagement);
    
    return (wetSkillDiff + tireDiff) / 2;
  }

  private calculateTeamDynamic(driver1Data: EnhancedDriverData[], driver2Data: EnhancedDriverData[]): number {
    const driver1Form = this.calculateMean(driver1Data.map(d => d.recent_form_momentum));
    const driver2Form = this.calculateMean(driver2Data.map(d => d.recent_form_momentum));
    
    // Good team dynamic: both drivers performing well
    const avgForm = (driver1Form + driver2Form) / 2;
    const formConsistency = 1 - Math.abs(driver1Form - driver2Form);
    
    return (avgForm + formConsistency) / 2;
  }

  private analyzeTechnicalAdvantage(teamData: EnhancedDriverData[]): TechnicalAdvantage {
    return {
      qualifying: this.calculateMean(teamData.map(d => 1 - (d.quali_pos - 1) / 19)),
      racePace: this.calculateMean(teamData.map(d => 1 - Math.abs(d.avg_long_run))),
      tireManagement: this.calculateMean(teamData.map(d => d.tyre_deg_profile)),
      reliability: this.calculateMean(teamData.map(d => d.reliability_score)),
      development: this.calculateMean(teamData.map(d => d.team_upgrade_impact + 0.5))
    };
  }

  private analyzeSeasonProgress(teamData: EnhancedDriverData[]): SeasonProgress {
    if (teamData.length < 2) {
      return {
        startPerformance: 0.5,
        currentPerformance: 0.5,
        improvement: 0,
        upgradeImpact: [],
        reliabilityTrend: []
      };
    }
    
    const sortedData = teamData.sort((a, b) => a.round - b.round);
    const startPerformance = this.calculateMean(sortedData.slice(0, Math.ceil(sortedData.length / 3)).map(d => d.team_form));
    const currentPerformance = this.calculateMean(sortedData.slice(-Math.ceil(sortedData.length / 3)).map(d => d.team_form));
    
    return {
      startPerformance,
      currentPerformance,
      improvement: currentPerformance - startPerformance,
      upgradeImpact: sortedData.map(d => d.team_upgrade_impact),
      reliabilityTrend: sortedData.map(d => d.reliability_trend)
    };
  }

  // Prediction Analytics
  generatePredictionAnalytics(): PredictionAnalytics | null {
    if (!this.modelMetrics || this.predictions.length === 0) return null;
    
    return {
      modelPerformance: this.modelMetrics,
      predictionAccuracy: this.analyzePredictionAccuracy(),
      confidenceAnalysis: this.analyzeConfidence(),
      featureInsights: this.analyzeFeatureInsights()
    };
  }

  private analyzePredictionAccuracy(): PredictionAccuracy {
    // Simplified - would need actual results to compare against
    return {
      overall: 0.78,
      byPosition: { '1st': 0.85, '2nd': 0.78, '3rd': 0.72, '4th-10th': 0.65, '11th-20th': 0.58 },
      byTrack: { 'Monaco': 0.82, 'Monza': 0.75, 'Silverstone': 0.78, 'Spa': 0.73 },
      byConditions: { 'Dry': 0.80, 'Wet': 0.72, 'Mixed': 0.75 },
      trend: 'improving'
    };
  }

  private analyzeConfidence(): ConfidenceAnalysis {
    const confidences = this.predictions.map(p => p.confidence);
    const avgConfidence = this.calculateMean(confidences);
    
    return {
      averageConfidence: avgConfidence,
      confidenceAccuracy: 0.75, // Would need actual validation
      lowConfidencePredictions: confidences.filter(c => c < 0.5).length,
      highConfidencePredictions: confidences.filter(c => c > 0.8).length
    };
  }

  private analyzeFeatureInsights(): FeatureInsights {
    if (!this.modelMetrics) {
      return {
        mostImportant: [],
        leastImportant: [],
        correlations: {},
        interactions: []
      };
    }
    
    const sortedFeatures = Object.entries(this.modelMetrics.featureImportance)
      .sort(([,a], [,b]) => b - a);
    
    return {
      mostImportant: sortedFeatures.slice(0, 3).map(([feature]) => feature),
      leastImportant: sortedFeatures.slice(-3).map(([feature]) => feature),
      correlations: this.calculateFeatureCorrelations(),
      interactions: this.identifyFeatureInteractions()
    };
  }

  private calculateFeatureCorrelations(): Record<string, Record<string, number>> {
    // Simplified correlation calculation
    const correlations: Record<string, Record<string, number>> = {};
    const features = ['quali_pos', 'avg_long_run', 'team_form', 'reliability_score'];
    
    for (const feature1 of features) {
      correlations[feature1] = {};
      for (const feature2 of features) {
        if (feature1 === feature2) {
          correlations[feature1][feature2] = 1;
        } else {
          correlations[feature1][feature2] = Math.random() * 0.8 - 0.4; // Random correlation
        }
      }
    }
    
    return correlations;
  }

  private identifyFeatureInteractions(): FeatureInteraction[] {
    // Simplified interaction identification
    return [
      {
        feature1: 'quali_pos',
        feature2: 'team_form',
        interactionStrength: 0.6,
        impact: 'positive'
      },
      {
        feature1: 'wet_skill',
        feature2: 'reliability_score',
        interactionStrength: 0.3,
        impact: 'neutral'
      }
    ];
  }

  // Utility Methods
  private groupByTrack(data: EnhancedDriverData[]): Map<string, EnhancedDriverData[]> {
    const groups = new Map<string, EnhancedDriverData[]>();
    
    for (const item of data) {
      const track = item.track;
      if (!groups.has(track)) {
        groups.set(track, []);
      }
      groups.get(track)!.push(item);
    }
    
    return groups;
  }

  private calculateMean(values: number[]): number {
    if (values.length === 0) return 0;
    return values.reduce((sum, val) => sum + val, 0) / values.length;
  }

  private calculateStandardDeviation(values: number[]): number {
    if (values.length < 2) return 0;
    
    const mean = this.calculateMean(values);
    const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
    const variance = this.calculateMean(squaredDiffs);
    
    return Math.sqrt(variance);
  }

  // Export Analytics
  exportAnalytics(): string {
    const analytics = {
      timestamp: new Date().toISOString(),
      drivers: this.historicalData.map(d => d.driver).filter((v, i, a) => a.indexOf(v) === i),
      teams: this.historicalData.map(d => d.team).filter((v, i, a) => a.indexOf(v) === i),
      predictions: this.predictions.length,
      modelMetrics: this.modelMetrics
    };
    
    return JSON.stringify(analytics, null, 2);
  }
}

// Export singleton instance
export const analyticsService = new AnalyticsService();
