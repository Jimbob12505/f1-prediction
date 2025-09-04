// Test file to debug ML model integration
import { mlModelService } from './ml-model-service';
import { EnhancedDriverData } from './f1-data-service';

// Test data
const testData: EnhancedDriverData[] = [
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
  }
];

export async function testMLModel() {
  console.log('Testing ML Model...');
  console.log('Test data:', testData);
  
  try {
    // Train model
    console.log('Training model...');
    const metrics = await mlModelService.trainModel(testData);
    console.log('Training metrics:', metrics);
    
    // Make predictions
    console.log('Making predictions...');
    const predictions = await mlModelService.predict(testData);
    console.log('Predictions:', predictions);
    
    return { success: true, metrics, predictions };
  } catch (error) {
    console.error('ML Model test failed:', error);
    return { success: false, error };
  }
}

// Test the model when this file is imported
if (typeof window !== 'undefined') {
  // Browser environment
  (window as any).testMLModel = testMLModel;
  console.log('ML Model test function available at window.testMLModel');
}
