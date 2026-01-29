-- Create enum for token sources
CREATE TYPE public.token_source AS ENUM ('online', 'walkin', 'priority', 'followup', 'emergency');

-- Create enum for token status
CREATE TYPE public.token_status AS ENUM ('allocated', 'in_progress', 'completed', 'cancelled', 'no_show');

-- Create doctors table
CREATE TABLE public.doctors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    specialization TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create time slots table
CREATE TABLE public.time_slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id UUID REFERENCES public.doctors(id) ON DELETE CASCADE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    max_capacity INTEGER NOT NULL DEFAULT 10,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE (doctor_id, start_time, date)
);

-- Create tokens table
CREATE TABLE public.tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slot_id UUID REFERENCES public.time_slots(id) ON DELETE CASCADE NOT NULL,
    token_number INTEGER NOT NULL,
    patient_name TEXT NOT NULL,
    patient_phone TEXT,
    source token_source NOT NULL,
    status token_status NOT NULL DEFAULT 'allocated',
    priority_score INTEGER NOT NULL DEFAULT 0,
    estimated_time TIME,
    actual_time TIME,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.time_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tokens ENABLE ROW LEVEL SECURITY;

-- Create public read policies (this is a demo/simulation system)
CREATE POLICY "Anyone can view doctors" ON public.doctors FOR SELECT USING (true);
CREATE POLICY "Anyone can view time slots" ON public.time_slots FOR SELECT USING (true);
CREATE POLICY "Anyone can view tokens" ON public.tokens FOR SELECT USING (true);

-- Create public write policies for demo
CREATE POLICY "Anyone can insert doctors" ON public.doctors FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can insert time slots" ON public.time_slots FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can insert tokens" ON public.tokens FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update tokens" ON public.tokens FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete tokens" ON public.tokens FOR DELETE USING (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_tokens_updated_at
BEFORE UPDATE ON public.tokens
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample doctors
INSERT INTO public.doctors (id, name, specialization) VALUES
    ('d1111111-1111-1111-1111-111111111111', 'Dr. Sarah Johnson', 'General Medicine'),
    ('d2222222-2222-2222-2222-222222222222', 'Dr. Michael Chen', 'Cardiology'),
    ('d3333333-3333-3333-3333-333333333333', 'Dr. Priya Sharma', 'Pediatrics');

-- Insert time slots for today
INSERT INTO public.time_slots (doctor_id, start_time, end_time, max_capacity, date) VALUES
    -- Dr. Sarah Johnson
    ('d1111111-1111-1111-1111-111111111111', '09:00', '10:00', 8, CURRENT_DATE),
    ('d1111111-1111-1111-1111-111111111111', '10:00', '11:00', 8, CURRENT_DATE),
    ('d1111111-1111-1111-1111-111111111111', '11:00', '12:00', 8, CURRENT_DATE),
    ('d1111111-1111-1111-1111-111111111111', '14:00', '15:00', 8, CURRENT_DATE),
    ('d1111111-1111-1111-1111-111111111111', '15:00', '16:00', 8, CURRENT_DATE),
    -- Dr. Michael Chen
    ('d2222222-2222-2222-2222-222222222222', '09:00', '10:00', 6, CURRENT_DATE),
    ('d2222222-2222-2222-2222-222222222222', '10:00', '11:00', 6, CURRENT_DATE),
    ('d2222222-2222-2222-2222-222222222222', '11:00', '12:00', 6, CURRENT_DATE),
    ('d2222222-2222-2222-2222-222222222222', '14:00', '15:00', 6, CURRENT_DATE),
    -- Dr. Priya Sharma
    ('d3333333-3333-3333-3333-333333333333', '09:00', '10:00', 10, CURRENT_DATE),
    ('d3333333-3333-3333-3333-333333333333', '10:00', '11:00', 10, CURRENT_DATE),
    ('d3333333-3333-3333-3333-333333333333', '11:00', '12:00', 10, CURRENT_DATE),
    ('d3333333-3333-3333-3333-333333333333', '14:00', '15:00', 10, CURRENT_DATE),
    ('d3333333-3333-3333-3333-333333333333', '15:00', '16:00', 10, CURRENT_DATE);