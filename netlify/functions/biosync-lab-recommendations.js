/**
 * BioSync Lab Recommendations Engine
 * Analyzes patient intake data and recommends specific blood labs
 * Based on symptoms, health goals, and medical history
 */

// Blood lab catalog with categories - Access Medical Labs naming
const bloodLabCatalog = {
  basicPanels: {
    'Basic Metabolic Panel': {
      includes: ['Glucose', 'Calcium', 'Sodium', 'Potassium', 'CO2', 'Chloride', 'BUN', 'Creatinine'],
      indicators: ['fatigue', 'weakness', 'muscle cramps', 'kidney', 'diabetes']
    },
    'Comprehensive Metabolic Panel': {
      includes: ['All BMP tests', 'ALT', 'AST', 'Alkaline Phosphatase', 'Bilirubin', 'Total Protein', 'Albumin'],
      indicators: ['liver', 'jaundice', 'abdominal pain', 'comprehensive health', 'annual physical']
    },
    'Complete Blood Count w/ Differential': {
      includes: ['White Blood Cells', 'Red Blood Cells', 'Hemoglobin', 'Hematocrit', 'Platelets', 'Differential'],
      indicators: ['fatigue', 'infection', 'anemia', 'bleeding', 'bruising', 'immune']
    },
    'Lipid Panel': {
      includes: ['Total Cholesterol', 'LDL', 'HDL', 'Triglycerides'],
      indicators: ['heart', 'cardiovascular', 'cholesterol', 'weight', 'family history']
    }
  },
  
  hormoneTests: {
    'Testosterone, Total': {
      indicators: ['low energy', 'libido', 'muscle loss', 'erectile', 'mood', 'male', 'fatigue']
    },
    'Testosterone, Free & Total': {
      indicators: ['detailed hormone', 'TRT', 'muscle building', 'athletic performance']
    },
    'Estradiol': {
      indicators: ['menopause', 'irregular periods', 'hot flashes', 'female', 'mood swings']
    },
    'DHEA-Sulfate': {
      indicators: ['adrenal', 'aging', 'stress', 'fatigue', 'immune']
    },
    'Cortisol': {
      indicators: ['stress', 'anxiety', 'sleep', 'weight gain', 'adrenal fatigue']
    },
    'Thyroid Panel': {
      indicators: ['thyroid', 'weight', 'cold', 'hair loss', 'fatigue', 'metabolism']
    },
    'Thyroid Panel Complete': {
      includes: ['TSH', 'Free T3', 'Free T4', 'Thyroid Antibodies'],
      indicators: ['hashimoto', 'graves', 'autoimmune', 'detailed thyroid']
    }
  },
  
  vitaminMinerals: {
    'Vitamin D, 25-Hydroxy': {
      indicators: ['bone', 'immune', 'depression', 'fatigue', 'muscle pain']
    },
    'Vitamin B12': {
      indicators: ['fatigue', 'neuropathy', 'memory', 'vegetarian', 'vegan']
    },
    'Folate': {
      indicators: ['pregnancy', 'anemia', 'fatigue', 'mood']
    },
    'Iron Panel': {
      includes: ['Serum Iron', 'TIBC', 'Transferrin Saturation'],
      indicators: ['anemia', 'fatigue', 'pale', 'weakness', 'heavy periods']
    },
    'Ferritin': {
      indicators: ['iron storage', 'fatigue', 'hair loss', 'restless legs']
    },
    'Magnesium': {
      indicators: ['muscle cramps', 'anxiety', 'sleep', 'migraines', 'heart palpitations']
    }
  },
  
  inflammatoryMarkers: {
    'C-Reactive Protein': {
      indicators: ['inflammation', 'joint pain', 'autoimmune', 'infection']
    },
    'C-Reactive Protein, High Sensitivity': {
      indicators: ['cardiovascular risk', 'heart disease', 'chronic inflammation']
    },
    'Homocysteine': {
      indicators: ['heart disease', 'stroke risk', 'B vitamin deficiency', 'MTHFR']
    },
    'Sedimentation Rate': {
      indicators: ['inflammation', 'arthritis', 'autoimmune', 'infection']
    }
  },
  
  specialtyTests: {
    'Hemoglobin A1c': {
      indicators: ['diabetes', 'prediabetes', 'blood sugar', 'metabolic syndrome']
    },
    'Insulin, Fasting': {
      indicators: ['insulin resistance', 'PCOS', 'metabolic syndrome', 'weight loss resistance']
    },
    'IGF-1': {
      indicators: ['growth hormone', 'anti-aging', 'muscle building', 'recovery']
    },
    'Prostate Specific Antigen': {
      indicators: ['prostate', 'male over 50', 'urinary issues']
    },
    'Celiac Panel': {
      indicators: ['gluten', 'digestive issues', 'bloating', 'diarrhea', 'autoimmune']
    },
    'Food Sensitivity Panel': {
      indicators: ['food allergies', 'IBS', 'chronic digestive', 'skin issues', 'migraines']
    }
  },
  
  comprehensivePanels: {
    'Executive Wellness Panel': {
      includes: ['CMP', 'CBC', 'Lipid Panel', 'TSH', 'Hemoglobin A1c', 'Vitamin D', 'B12', 'Ferritin'],
      indicators: ['annual physical', 'comprehensive', 'executive', 'preventive']
    },
    'Hormone Optimization Panel': {
      includes: ['Total & Free Testosterone', 'Estradiol', 'DHEA-S', 'Cortisol', 'Thyroid Panel Complete', 'IGF-1'],
      indicators: ['hormone optimization', 'anti-aging', 'performance', 'vitality']
    },
    'Wellness Plus Panel': {
      includes: ['Hormone Panel', 'IGF-1', 'Inflammatory Markers', 'Nutrient Panel', 'Metabolic Markers'],
      indicators: ['longevity', 'anti-aging', 'optimization', 'biohacking']
    }
  }
};

// Service recommendations based on lab results
const serviceRecommendations = {
  'Hormone Replacement Therapy': ['low testosterone', 'menopause', 'hormone imbalance'],
  'IV Nutrition Therapy': ['nutrient deficiency', 'fatigue', 'immune support'],
  'Peptide Therapy': ['anti-aging', 'muscle building', 'recovery', 'weight loss'],
  'Weight Loss Program': ['metabolic syndrome', 'insulin resistance', 'obesity'],
  'Functional Medicine Consultation': ['complex symptoms', 'autoimmune', 'chronic conditions'],
  'Nutrition Counseling': ['digestive issues', 'food sensitivities', 'weight management'],
  'Stress Management Program': ['high cortisol', 'adrenal fatigue', 'anxiety']
};

// Analyze symptoms and recommend labs
function analyzeAndRecommendLabs(intakeData) {
  const recommendations = {
    immediate: [],
    suggested: [],
    optional: []
  };
  
  // Extract relevant data
  const symptoms = [
    ...(intakeData.current_symptoms || []),
    ...(intakeData.health_concerns || []),
    intakeData.primary_concern,
    intakeData.health_goals
  ].filter(Boolean).join(' ').toLowerCase();
  
  const age = intakeData.age ? parseInt(intakeData.age) : null;
  const gender = (intakeData.gender || '').toLowerCase();
  const medications = (intakeData.current_medications || '').toLowerCase();
  
  // Check each lab category
  for (const [category, labs] of Object.entries(bloodLabCatalog)) {
    for (const [labName, labInfo] of Object.entries(labs)) {
      let relevanceScore = 0;
      
      // Check if symptoms match indicators
      if (labInfo.indicators) {
        for (const indicator of labInfo.indicators) {
          if (symptoms.includes(indicator)) {
            relevanceScore += 2;
          }
        }
      }
      
      // Age and gender specific recommendations
      if (labName.includes('PSA') && gender === 'male' && age > 50) {
        relevanceScore += 3;
      }
      
      if (labName.includes('Testosterone') && gender === 'male' && symptoms.includes('fatigue')) {
        relevanceScore += 2;
      }
      
      if (labName.includes('Estradiol') && gender === 'female') {
        relevanceScore += 1;
      }
      
      // Add to appropriate recommendation level
      if (relevanceScore >= 4) {
        recommendations.immediate.push({
          name: labName,
          category,
          reason: 'Highly relevant based on your symptoms',
          includes: labInfo.includes
        });
      } else if (relevanceScore >= 2) {
        recommendations.suggested.push({
          name: labName,
          category,
          reason: 'May provide valuable insights',
          includes: labInfo.includes
        });
      } else if (relevanceScore === 1) {
        recommendations.optional.push({
          name: labName,
          category,
          reason: 'Consider for comprehensive assessment',
          includes: labInfo.includes
        });
      }
    }
  }
  
  // Always recommend basic panels if none selected
  if (recommendations.immediate.length === 0) {
    recommendations.immediate.push({
      name: 'Comprehensive Metabolic Panel (CMP)',
      category: 'basicPanels',
      reason: 'Essential baseline health assessment',
      includes: bloodLabCatalog.basicPanels['Comprehensive Metabolic Panel (CMP)'].includes
    });
    
    recommendations.immediate.push({
      name: 'Complete Blood Count (CBC) with Differential',
      category: 'basicPanels',
      reason: 'Essential baseline health assessment',
      includes: bloodLabCatalog.basicPanels['Complete Blood Count (CBC) with Differential'].includes
    });
  }
  
  return recommendations;
}

// Generate service recommendations based on symptoms
function generateServiceRecommendations(intakeData) {
  const recommended = [];
  const symptoms = [
    ...(intakeData.current_symptoms || []),
    ...(intakeData.health_concerns || []),
    intakeData.primary_concern,
    intakeData.health_goals
  ].filter(Boolean).join(' ').toLowerCase();
  
  for (const [service, indicators] of Object.entries(serviceRecommendations)) {
    for (const indicator of indicators) {
      if (symptoms.includes(indicator)) {
        recommended.push(service);
        break;
      }
    }
  }
  
  return recommended;
}

// Export functions for use in other modules
module.exports = {
  analyzeAndRecommendLabs,
  generateServiceRecommendations
};

// Main handler
exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }
  
  try {
    const intakeData = JSON.parse(event.body);
    
    // Generate lab recommendations
    const labRecommendations = analyzeAndRecommendLabs(intakeData);
    
    // Generate service recommendations
    const serviceRecommendations = generateServiceRecommendations(intakeData);
    
    // Format response
    const response = {
      labRecommendations,
      serviceRecommendations,
      summary: {
        totalRecommendedLabs: labRecommendations.immediate.length + labRecommendations.suggested.length,
        immediateLabsCount: labRecommendations.immediate.length,
        suggestedServicesCount: serviceRecommendations.length
      }
    };
    
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(response)
    };
    
  } catch (error) {
    console.error('Lab recommendation error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Failed to generate recommendations' })
    };
  }
};