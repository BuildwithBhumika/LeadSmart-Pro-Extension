// LeadSmart Pro - Hybrid AI Integration
// Rule-Based + OpenAI API for Advanced Analysis

// ============================================
// RULE-BASED AI FOR INSTANT CATEGORIZATION
// ============================================

function analyzeURL(url) {
  const analysis = {
    url: url,
    summary: '',
    category: '',
    score: 0,
    priority: '',
    suggestions: [],
    aiEnhanced: false
  };

  try {
    const urlObj = new URL(url);
    const domain = urlObj.hostname.toLowerCase();
    const path = urlObj.pathname.toLowerCase();
    const fullUrl = url.toLowerCase();

    // 1. CATEGORIZATION (Rule-based for instant results)
    analysis.category = categorizeURL(domain, path, fullUrl);

    // 2. SCORING (1-10 based on relevance indicators)
    analysis.score = scoreURL(domain, path, fullUrl, analysis.category);

    // 3. PRIORITY LEVEL
    if (analysis.score >= 8) analysis.priority = 'high';
    else if (analysis.score >= 5) analysis.priority = 'medium';
    else analysis.priority = 'low';

    // 4. BASIC SUMMARY GENERATION (Rule-based)
    analysis.summary = generateSummary(domain, path, analysis.category, analysis.score);

    // 5. SMART SUGGESTIONS (Rule-based)
    analysis.suggestions = generateSuggestions(domain, analysis.category);

  } catch (error) {
    analysis.category = 'Invalid URL';
    analysis.summary = 'Could not analyze this URL';
    analysis.score = 1;
    analysis.priority = 'low';
  }

  return analysis;
}

// ============================================
// OPENAI ENHANCEMENT (Optional)
// ============================================

async function enhanceWithOpenAI(lead, apiKey) {
  if (!apiKey || apiKey.trim() === '') {
    return lead; // Return original if no API key
  }

  try {
    const prompt = `Analyze this business lead URL and provide insights:
URL: ${lead.url}
Category: ${lead.category}
Current Score: ${lead.score}/10

Please provide:
1. A one-sentence professional summary of what this lead represents
2. One specific follow-up action suggestion (e.g., "Schedule product demo call" or "Send pricing inquiry email")
3. Brief insight on business potential

Keep response concise and professional.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a B2B sales assistant helping analyze business leads. Provide concise, actionable insights.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 150,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      throw new Error('OpenAI API request failed');
    }

    const data = await response.json();
    const aiInsight = data.choices[0].message.content.trim();

    // Enhance lead with AI insights
    lead.aiSummary = aiInsight;
    lead.aiEnhanced = true;
    
    // Extract follow-up action from AI response
    const actionMatch = aiInsight.match(/(?:action|follow-?up|suggest|recommend)[:\s]+([^.]+)/i);
    if (actionMatch) {
      lead.followUpAction = actionMatch[1].trim();
    }

    return lead;

  } catch (error) {
    console.error('OpenAI enhancement error:', error);
    // Fallback to rule-based analysis
    lead.followUpAction = getDefaultFollowUpAction(lead.category, lead.priority);
    return lead;
  }
}

// ============================================
// CATEGORIZATION LOGIC
// ============================================

function categorizeURL(domain, path, fullUrl) {
  // Business & Corporate
  if (domain.includes('company') || domain.includes('corp') || domain.includes('business') ||
      domain.includes('inc.com') || domain.includes('ltd.com')) {
    return 'Potential Client';
  }

  // Job Portals & Career Sites
  if (domain.includes('linkedin') || domain.includes('indeed') || domain.includes('glassdoor') ||
      path.includes('jobs') || path.includes('careers') || path.includes('hiring')) {
    return 'Job Portal';
  }

  // E-commerce & Online Stores
  if (domain.includes('shop') || domain.includes('store') || domain.includes('amazon') ||
      domain.includes('ebay') || path.includes('product') || path.includes('cart')) {
    return 'E-Commerce';
  }

  // Tech & SaaS Companies
  if (domain.includes('tech') || domain.includes('software') || domain.includes('saas') ||
      domain.includes('app') || domain.includes('cloud') || domain.includes('digital')) {
    return 'Tech/SaaS Partner';
  }

  // Social Media & Marketing
  if (domain.includes('facebook') || domain.includes('twitter') || domain.includes('instagram') ||
      domain.includes('tiktok') || domain.includes('social')) {
    return 'Social Media';
  }

  // News & Media
  if (domain.includes('news') || domain.includes('media') || domain.includes('blog') ||
      domain.includes('press') || domain.includes('magazine')) {
    return 'Media/News';
  }

  // Education & Learning
  if (domain.includes('edu') || domain.includes('university') || domain.includes('course') ||
      domain.includes('learn') || domain.includes('academy')) {
    return 'Education';
  }

  // Government & Non-Profit
  if (domain.includes('.gov') || domain.includes('government') || domain.includes('nonprofit') ||
      domain.includes('.org')) {
    return 'Government/NGO';
  }

  // Financial Services
  if (domain.includes('bank') || domain.includes('finance') || domain.includes('invest') ||
      domain.includes('payment') || domain.includes('stripe') || domain.includes('paypal')) {
    return 'Financial Service';
  }

  // B2B Services
  if (path.includes('b2b') || path.includes('enterprise') || path.includes('business') ||
      domain.includes('services')) {
    return 'B2B Service';
  }

  return 'General Website';
}

// ============================================
// SCORING LOGIC
// ============================================

function scoreURL(domain, path, fullUrl, category) {
  let score = 5; // Base score

  // High-value categories
  const highValueCategories = ['Potential Client', 'Tech/SaaS Partner', 'B2B Service', 'Financial Service'];
  if (highValueCategories.includes(category)) score += 3;

  // Medium-value categories
  const mediumValueCategories = ['Job Portal', 'E-Commerce', 'Media/News'];
  if (mediumValueCategories.includes(category)) score += 1;

  // Domain quality indicators
  if (domain.includes('.com') && !domain.includes('free')) score += 1;
  if (domain.length < 15) score += 1;
  if (domain.split('.').length === 2) score += 1;

  // Business indicators in path
  if (path.includes('contact') || path.includes('about') || path.includes('team')) score += 1;
  if (path.includes('pricing') || path.includes('demo') || path.includes('trial')) score += 2;
  if (path.includes('enterprise') || path.includes('business')) score += 2;

  // Professional keywords
  const professionalKeywords = ['professional', 'corporate', 'premium', 'pro', 'business'];
  if (professionalKeywords.some(kw => fullUrl.includes(kw))) score += 1;

  // Negative indicators
  if (domain.includes('spam') || domain.includes('ads') || domain.includes('click')) score -= 3;
  if (path.includes('unsubscribe') || path.includes('login')) score -= 1;

  return Math.max(1, Math.min(10, score));
}

// ============================================
// SUMMARY GENERATION
// ============================================

function generateSummary(domain, path, category, score) {
  const domainName = domain.replace('www.', '').split('.')[0];
  const capitalizedDomain = domainName.charAt(0).toUpperCase() + domainName.slice(1);

  let summary = '';

  switch (category) {
    case 'Potential Client':
      summary = `${capitalizedDomain} is a business website with high B2B outreach potential`;
      break;
    case 'Tech/SaaS Partner':
      summary = `${capitalizedDomain} is a technology company suitable for partnerships and integrations`;
      break;
    case 'Job Portal':
      summary = `${capitalizedDomain} is a job platform useful for recruitment and talent sourcing`;
      break;
    case 'E-Commerce':
      summary = `${capitalizedDomain} is an e-commerce platform with vendor partnership opportunities`;
      break;
    case 'B2B Service':
      summary = `${capitalizedDomain} offers B2B services with enterprise solution potential`;
      break;
    case 'Financial Service':
      summary = `${capitalizedDomain} provides financial services with fintech partnership opportunities`;
      break;
    case 'Social Media':
      summary = `${capitalizedDomain} is a social platform useful for marketing and engagement`;
      break;
    case 'Media/News':
      summary = `${capitalizedDomain} is a media outlet good for PR and brand visibility`;
      break;
    case 'Education':
      summary = `${capitalizedDomain} is an educational platform with training collaboration potential`;
      break;
    case 'Government/NGO':
      summary = `${capitalizedDomain} is a government/non-profit with public sector opportunities`;
      break;
    default:
      summary = `${capitalizedDomain} requires further analysis to identify specific opportunities`;
  }

  return summary;
}

// ============================================
// SUGGESTIONS
// ============================================

function generateSuggestions(domain, category) {
  const suggestions = [];

  switch (category) {
    case 'Potential Client':
      suggestions.push('Research company leadership on LinkedIn');
      suggestions.push('Find similar businesses in the industry');
      break;
    case 'Tech/SaaS Partner':
      suggestions.push('Check integration marketplace listings');
      suggestions.push('Explore tech partnership programs');
      break;
    case 'Job Portal':
      suggestions.push('Visit career pages and job boards');
      suggestions.push('Connect with HR on professional networks');
      break;
    case 'E-Commerce':
      suggestions.push('Research vendor programs and suppliers');
      suggestions.push('Analyze competitor platforms');
      break;
    case 'B2B Service':
      suggestions.push('Explore business directory listings');
      suggestions.push('Find similar B2B providers');
      break;
    default:
      suggestions.push('Analyze website for lead opportunities');
      suggestions.push('Research related businesses');
  }

  return suggestions;
}

// ============================================
// DEFAULT FOLLOW-UP ACTIONS
// ============================================

function getDefaultFollowUpAction(category, priority) {
  const actions = {
    'Potential Client': {
      high: 'Schedule discovery call with decision maker',
      medium: 'Send personalized introduction email',
      low: 'Add to quarterly outreach list'
    },
    'Tech/SaaS Partner': {
      high: 'Propose integration partnership meeting',
      medium: 'Research partnership programs',
      low: 'Monitor for collaboration opportunities'
    },
    'Job Portal': {
      high: 'Contact recruitment team immediately',
      medium: 'Submit partnership inquiry',
      low: 'Save for future recruitment needs'
    },
    'E-Commerce': {
      high: 'Reach out to vendor relations team',
      medium: 'Research marketplace opportunities',
      low: 'Track for seasonal campaigns'
    },
    'B2B Service': {
      high: 'Request enterprise demo or trial',
      medium: 'Send business inquiry email',
      low: 'Add to service provider database'
    }
  };

  return actions[category]?.[priority] || 'Follow up within 48 hours';
}

// Export functions
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { analyzeURL, enhanceWithOpenAI };
}
