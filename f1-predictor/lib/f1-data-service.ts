import Papa from 'papaparse';

// Types for F1 data
export interface F1Driver {
  id: string;
  code: string;
  name: string;
  nationality: string;
  dateOfBirth: string;
}

export interface F1Team {
  id: string;
  name: string;
  nationality: string;
  constructorId: string;
}

export interface F1Circuit {
  id: string;
  name: string;
  location: string;
  country: string;
  lat: number;
  lng: number;
  alt: number;
  url: string;
}

export interface F1Season {
  year: number;
  url: string;
}

export interface F1Race {
  season: number;
  round: number;
  url: string;
  raceName: string;
  circuitId: string;
  date: string;
  time: string;
  fp1Date?: string;
  fp1Time?: string;
  fp2Date?: string;
  fp2Time?: string;
  fp3Date?: string;
  fp3Time?: string;
  qualiDate?: string;
  qualiTime?: string;
  sprintDate?: string;
  sprintTime?: string;
}

export interface F1QualifyingResult {
  season: number;
  round: number;
  position: number;
  driverId: string;
  constructorId: string;
  q1?: string;
  q2?: string;
  q3?: string;
}

export interface F1RaceResult {
  season: number;
  round: number;
  position: number;
  positionText: string;
  points: number;
  driverId: string;
  constructorId: string;
  grid: number;
  status: string;
  time?: string;
  fastestLap?: string;
  fastestLapTime?: string;
  fastestLapSpeed?: string;
}

export interface F1LapTime {
  season: number;
  round: number;
  driverId: string;
  lap: number;
  position: number;
  time: string;
  milliseconds: number;
}

export interface F1PitStop {
  season: number;
  round: number;
  driverId: string;
  stop: number;
  lap: number;
  time: string;
  duration: string;
}

export interface F1Weather {
  season: number;
  round: number;
  airTemp?: number;
  humidity?: number;
  pressure?: number;
  rainfall?: number;
  trackTemp?: number;
  windDirection?: number;
  windSpeed?: number;
}

export interface F1TireData {
  season: number;
  round: number;
  driverId: string;
  compound: string;
  stint: number;
  lapStart: number;
  lapEnd: number;
  performance: number; // Relative performance metric
}

export interface EnhancedDriverData {
  driver: string;
  team: string;
  track: string;
  year: number;
  round: number;
  quali_pos: number;
  quali_gap: number;
  avg_long_run: number;
  team_form: number;
  track_type: string;
  pit_crew_score: number;
  strategy_score: number;
  reliability_score: number;
  wet_skill: number;
  tyre_deg_profile: number;
  // New enhanced features
  head_to_head_quali: number;
  head_to_head_race: number;
  wet_weather_performance: number;
  tire_management_score: number;
  recent_form_momentum: number;
  track_specific_advantage: number;
  team_upgrade_impact: number;
  reliability_trend: number;
}

// F1 Data Service Class
export class F1DataService {
  private baseUrl = 'http://ergast.com/api/f1';
  private cache = new Map<string, { data: any; timestamp: number }>();
  private cacheExpiry = 5 * 60 * 1000; // 5 minutes

  constructor() {
    // Initialize with sample data if no real data available
    this.initializeSampleData();
  }

  private async makeRequest<T>(endpoint: string): Promise<T> {
    const cacheKey = endpoint;
    const cached = this.cache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.cacheExpiry) {
      return cached.data;
    }

    try {
      const response = await fetch(`${this.baseUrl}${endpoint}.json`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      const result = data.MRData;
      
      this.cache.set(cacheKey, { data: result, timestamp: Date.now() });
      return result;
    } catch (error) {
      console.warn(`Failed to fetch from API: ${endpoint}`, error);
      // Return cached data if available, even if expired
      if (cached) return cached.data;
      throw error;
    }
  }

  // Get current season data
  async getCurrentSeason(): Promise<number> {
    const currentYear = new Date().getFullYear();
    return currentYear;
  }

  // Get all seasons
  async getSeasons(): Promise<F1Season[]> {
    const data = await this.makeRequest<any>('/seasons');
    return data.SeasonTable?.Seasons || [];
  }

  // Get circuits
  async getCircuits(): Promise<F1Circuit[]> {
    const data = await this.makeRequest<any>('/circuits');
    return data.CircuitTable?.Circuits || [];
  }

  // Get drivers
  async getDrivers(season?: number): Promise<F1Driver[]> {
    const endpoint = season ? `/${season}/drivers` : '/drivers';
    const data = await this.makeRequest<any>(endpoint);
    return data.DriverTable?.Drivers || [];
  }

  // Get constructors/teams
  async getConstructors(season?: number): Promise<F1Team[]> {
    const endpoint = season ? `/${season}/constructors` : '/constructors';
    const data = await this.makeRequest<any>(endpoint);
    return data.ConstructorTable?.Constructors || [];
  }

  // Get races for a season
  async getRaces(season: number): Promise<F1Race[]> {
    const data = await this.makeRequest<any>(`/${season}`);
    return data.RaceTable?.Races || [];
  }

  // Get qualifying results
  async getQualifyingResults(season: number, round: number): Promise<F1QualifyingResult[]> {
    const data = await this.makeRequest<any>(`/${season}/${round}/qualifying`);
    return data.RaceTable?.Races?.[0]?.QualifyingResults || [];
  }

  // Get race results
  async getRaceResults(season: number, round: number): Promise<F1RaceResult[]> {
    const data = await this.makeRequest<any>(`/${season}/${round}/results`);
    return data.RaceTable?.Races?.[0]?.Results || [];
  }

  // Get lap times
  async getLapTimes(season: number, round: number, driverId?: string): Promise<F1LapTime[]> {
    const endpoint = driverId 
      ? `/${season}/${round}/drivers/${driverId}/laps`
      : `/${season}/${round}/laps`;
    const data = await this.makeRequest<any>(endpoint);
    return data.RaceTable?.Races?.[0]?.Laps || [];
  }

  // Get pit stops
  async getPitStops(season: number, round: number): Promise<F1PitStop[]> {
    const data = await this.makeRequest<any>(`/${season}/${round}/pitstops`);
    return data.RaceTable?.Races?.[0]?.PitStops || [];
  }

  // Enhanced data processing methods
  async getEnhancedDriverData(season: number, round: number): Promise<EnhancedDriverData[]> {
    try {
      const [qualiResults, raceResults, lapTimes, pitStops] = await Promise.all([
        this.getQualifyingResults(season, round),
        this.getRaceResults(season, round),
        this.getLapTimes(season, round),
        this.getPitStops(season, round)
      ]);

      // Get driver and constructor info
      const [drivers, constructors] = await Promise.all([
        this.getDrivers(season),
        this.getConstructors(season)
      ]);

      // Create driver lookup maps
      const driverMap = new Map(drivers.map(d => [d.id, d]));
      const constructorMap = new Map(constructors.map(c => [c.id, c]));

      // Process and enhance the data
      return this.processEnhancedData(
        qualiResults, 
        raceResults, 
        lapTimes, 
        pitStops,
        driverMap,
        constructorMap,
        season,
        round
      );
    } catch (error) {
      console.error('Failed to get enhanced driver data:', error);
      return this.getSampleEnhancedData();
    }
  }

  private processEnhancedData(
    qualiResults: F1QualifyingResult[],
    raceResults: F1RaceResult[],
    lapTimes: F1LapTime[],
    pitStops: F1PitStop[],
    driverMap: Map<string, F1Driver>,
    constructorMap: Map<string, F1Team>,
    season: number,
    round: number
  ): EnhancedDriverData[] {
    const enhancedData: EnhancedDriverData[] = [];

    for (const quali of qualiResults) {
      const driver = driverMap.get(quali.driverId);
      const constructor = constructorMap.get(quali.constructorId);
      
      if (!driver || !constructor) continue;

      // Calculate qualifying gap (simplified - in real implementation you'd need actual lap times)
      const qualiGap = this.calculateQualifyingGap(quali, qualiResults);
      
      // Calculate long run pace from lap times
      const longRunPace = this.calculateLongRunPace(lapTimes, quali.driverId);
      
      // Calculate team form (simplified - would need historical data)
      const teamForm = this.calculateTeamForm(season, round, quali.constructorId);
      
      // Calculate other metrics
      const wetSkill = this.calculateWetSkill(quali.driverId, season);
      const tireDegProfile = this.calculateTireDegProfile(pitStops, quali.driverId);
      
      enhancedData.push({
        driver: driver.name,
        team: constructor.name,
        track: `Round ${round}`, // Would need actual circuit name
        year: season,
        round,
        quali_pos: quali.position,
        quali_gap: qualiGap,
        avg_long_run: longRunPace,
        team_form: teamForm,
        track_type: 'Mixed', // Would need actual track characteristics
        pit_crew_score: this.calculatePitCrewScore(pitStops, quali.driverId),
        strategy_score: this.calculateStrategyScore(quali.driverId, season),
        reliability_score: this.calculateReliabilityScore(quali.driverId, season),
        wet_skill: wetSkill,
        tyre_deg_profile: tireDegProfile,
        head_to_head_quali: this.calculateHeadToHeadQuali(quali.driverId, season),
        head_to_head_race: this.calculateHeadToHeadRace(quali.driverId, season),
        wet_weather_performance: wetSkill, // Simplified
        tire_management_score: tireDegProfile, // Simplified
        recent_form_momentum: this.calculateFormMomentum(quali.driverId, season, round),
        track_specific_advantage: this.calculateTrackAdvantage(quali.driverId, season, round),
        team_upgrade_impact: this.calculateTeamUpgradeImpact(quali.constructorId, season),
        reliability_trend: this.calculateReliabilityTrend(quali.driverId, season)
      });
    }

    return enhancedData;
  }

  // Helper methods for calculating enhanced features
  private calculateQualifyingGap(quali: F1QualifyingResult, allQuali: F1QualifyingResult[]): number {
    if (quali.position === 1) return 0;
    
    // Simplified calculation - in reality you'd need actual lap times
    const polePosition = allQuali.find(q => q.position === 1);
    if (!polePosition) return 0;
    
    // Estimate gap based on position (rough approximation)
    return (quali.position - 1) * 0.1;
  }

  private calculateLongRunPace(lapTimes: F1LapTime[], driverId: string): number {
    const driverLaps = lapTimes.filter(lt => lt.driverId === driverId);
    if (driverLaps.length === 0) return 0;
    
    // Calculate average lap time relative to fastest lap
    const fastestLap = Math.min(...driverLaps.map(lt => lt.milliseconds));
    const avgLap = driverLaps.reduce((sum, lt) => sum + lt.milliseconds, 0) / driverLaps.length;
    
    // Return relative performance (negative is better)
    return (avgLap - fastestLap) / 1000; // Convert to seconds
  }

  private calculateTeamForm(season: number, round: number, constructorId: string): number {
    // Simplified - would need historical data analysis
    return 0.5 + Math.random() * 0.4; // Random between 0.5 and 0.9
  }

  private calculateWetSkill(driverId: string, season: number): number {
    // Simplified - would need wet weather race analysis
    return 0.4 + Math.random() * 0.6; // Random between 0.4 and 1.0
  }

  private calculateTireDegProfile(pitStops: F1PitStop[], driverId: string): number {
    const driverPits = pitStops.filter(ps => ps.driverId === driverId);
    if (driverPits.length === 0) return 0.5;
    
    // Calculate average stint length (longer = better tire management)
    const avgStintLength = driverPits.reduce((sum, ps) => sum + (ps.lap - (ps.stop === 1 ? 0 : driverPits[ps.stop - 2]?.lap || 0)), 0) / driverPits.length;
    
    // Normalize to 0-1 scale (longer stints = higher score)
    return Math.min(avgStintLength / 20, 1.0);
  }

  private calculatePitCrewScore(pitStops: F1PitStop[], driverId: string): number {
    const driverPits = pitStops.filter(ps => ps.driverId === driverId);
    if (driverPits.length === 0) return 0.5;
    
    // Calculate average pit stop time (faster = better)
    const avgPitTime = driverPits.reduce((sum, ps) => {
      const time = parseFloat(ps.duration);
      return sum + (isNaN(time) ? 3.0 : time);
    }, 0) / driverPits.length;
    
    // Normalize to 0-1 scale (faster = higher score)
    return Math.max(0, 1 - (avgPitTime - 2.0) / 2.0);
  }

  private calculateStrategyScore(driverId: string, season: number): number {
    // Simplified - would need strategy analysis
    return 0.5 + Math.random() * 0.4;
  }

  private calculateReliabilityScore(driverId: string, season: number): number {
    // Simplified - would need DNF analysis
    return 0.8 + Math.random() * 0.2;
  }

  private calculateHeadToHeadQuali(driverId: string, season: number): number {
    // Simplified - would need head-to-head qualifying analysis
    return -0.2 + Math.random() * 0.4;
  }

  private calculateHeadToHeadRace(driverId: string, season: number): number {
    // Simplified - would need head-to-head race analysis
    return -0.2 + Math.random() * 0.4;
  }

  private calculateFormMomentum(driverId: string, season: number, round: number): number {
    // Simplified - would need recent race analysis
    return -0.3 + Math.random() * 0.6;
  }

  private calculateTrackAdvantage(driverId: string, season: number, round: number): number {
    // Simplified - would need track-specific performance analysis
    return -0.2 + Math.random() * 0.4;
  }

  private calculateTeamUpgradeImpact(constructorId: string, season: number): number {
    // Simplified - would need upgrade package analysis
    return -0.1 + Math.random() * 0.2;
  }

  private calculateReliabilityTrend(driverId: string, season: number): number {
    // Simplified - would need reliability trend analysis
    return -0.1 + Math.random() * 0.2;
  }

  // Initialize with sample data
  private initializeSampleData(): void {
    // This will be used when real API data is not available
    console.log('F1 Data Service initialized with sample data fallback');
  }

  // Get sample enhanced data for development/testing
  private getSampleEnhancedData(): EnhancedDriverData[] {
    return [
      {
        driver: "Max Verstappen",
        team: "Red Bull",
        track: "Monza",
        year: 2024,
        round: 16,
        quali_pos: 1,
        quali_gap: -0.20,
        avg_long_run: -0.35,
        team_form: 0.92,
        track_type: "Low DF",
        pit_crew_score: 0.85,
        strategy_score: 0.84,
        reliability_score: 0.98,
        wet_skill: 0.82,
        tyre_deg_profile: 0.40,
        head_to_head_quali: 0.15,
        head_to_head_race: 0.25,
        wet_weather_performance: 0.82,
        tire_management_score: 0.40,
        recent_form_momentum: 0.30,
        track_specific_advantage: 0.10,
        team_upgrade_impact: 0.05,
        reliability_trend: 0.02
      },
      {
        driver: "Lando Norris",
        team: "McLaren",
        track: "Monza",
        year: 2024,
        round: 16,
        quali_pos: 2,
        quali_gap: 0.00,
        avg_long_run: -0.18,
        team_form: 0.88,
        track_type: "Low DF",
        pit_crew_score: 0.80,
        strategy_score: 0.78,
        reliability_score: 0.96,
        wet_skill: 0.75,
        tyre_deg_profile: 0.46,
        head_to_head_quali: 0.08,
        head_to_head_race: 0.12,
        wet_weather_performance: 0.75,
        tire_management_score: 0.46,
        recent_form_momentum: 0.25,
        track_specific_advantage: 0.08,
        team_upgrade_impact: 0.08,
        reliability_trend: 0.01
      }
    ];
  }

  // Real-time data update methods
  async startRealTimeUpdates(callback: (data: EnhancedDriverData[]) => void): Promise<void> {
    // In a real implementation, this would set up WebSocket connections
    // or polling to get live data during race weekends
    console.log('Real-time updates not yet implemented');
  }

  async stopRealTimeUpdates(): Promise<void> {
    // Clean up real-time connections
    console.log('Real-time updates stopped');
  }
}

// Export singleton instance
export const f1DataService = new F1DataService();
