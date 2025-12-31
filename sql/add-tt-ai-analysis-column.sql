-- Add AI analysis columns to tt_intakes table
ALTER TABLE public.tt_intakes 
ADD COLUMN IF NOT EXISTS ai_analysis TEXT,
ADD COLUMN IF NOT EXISTS ai_generated_at TIMESTAMP WITH TIME ZONE;

-- Add comment for documentation
COMMENT ON COLUMN public.tt_intakes.ai_analysis IS 'AI-generated health analysis and recommendations';
COMMENT ON COLUMN public.tt_intakes.ai_generated_at IS 'Timestamp when AI analysis was generated';

-- Grant permissions
GRANT UPDATE (ai_analysis, ai_generated_at) ON public.tt_intakes TO authenticated;
GRANT SELECT (ai_analysis, ai_generated_at) ON public.tt_intakes TO authenticated;

-- Confirm columns were added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'tt_intakes' 
AND column_name IN ('ai_analysis', 'ai_generated_at');