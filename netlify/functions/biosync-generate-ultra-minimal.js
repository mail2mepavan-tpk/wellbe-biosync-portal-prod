exports.handler = async (event) => {
  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ 
      success: true,
      clinical_analysis: "<h2>Test Response</h2><p>PDF reading is being fixed.</p>",
      documents_analyzed: 0
    })
  };
};