"""Educational content and structured wellness reference data for NeuroDetect.

All content is strictly educational and for general wellness awareness only.
It does not claim to prevent, treat, or cure brain tumors, nor does it
provide medical diagnoses or invent clinician/clinic records.
"""

MEDICAL_DISCLAIMERS = {
    "general": (
        "Educational & Wellness Awareness Only: This module supports general brain "
        "health and daily wellness. Most brain tumors have no known preventable cause, "
        "and lifestyle habits, foods, or exercises do not prevent, treat, or cure brain "
        "tumors. Always consult a qualified healthcare professional for medical advice."
    ),
    "nutrition": (
        "Dietary Notice: Balanced nutrition supports overall brain, vascular, and "
        "metabolic health, but no specific food, nutrient, or diet prevents or cures "
        "brain tumors. Discuss personalized dietary changes with your physician or a "
        "registered dietitian, especially during medical treatment."
    ),
    "doctors": (
        "Specialist & Directory Notice: Specialist descriptions are general educational "
        "summaries. Live doctor and hospital searches query Google Maps Platform Places API (New) "
        "and display publicly listed provider data only. NeuroDetect does not recommend or rank "
        "the 'best' doctor, and never fabricates clinician names, ratings, or phone numbers."
    ),
    "exercise": (
        "Activity Safety Notice: Adapt every movement to your current ability and "
        "energy level. If you experience dizziness, headaches, seizures, vision changes, "
        "weakness, or balance issues, stop immediately and consult a medical professional "
        "before attempting physical activity."
    ),
    "symptoms": (
        "Not a Diagnostic Tool: Neurological symptoms can stem from many common, "
        "non-tumor conditions (such as migraines, tension, inner-ear issues, or stress). "
        "This information does not provide automated diagnosis. Seek prompt evaluation "
        "for persistent changes and emergency care for sudden severe symptoms."
    ),
}

FOOD_CATEGORIES = [
    "All",
    "Fruits & Vegetables",
    "Nuts & Seeds",
    "Whole Grains",
    "Protein-Rich Foods",
    "Fish & Healthy Fats",
    "Hydration",
]

MEAL_CATEGORIES = ["All", "Breakfast", "Lunch", "Dinner", "Snack"]

FOODS = [
    {
        "id": "blueberries",
        "name": "Blueberries & Dark Berries",
        "category": "Fruits & Vegetables",
        "meals": ["Breakfast", "Snack"],
        "icon": "cherry",
        "accent": "violet",
        "benefits": "Rich in anthocyanins and polyphenols that support cellular antioxidant defense and normal cognitive aging.",
        "serving": "1/2 to 1 cup fresh or frozen berries",
        "meal_idea": "Fold into warm oatmeal or blend with plain yogurt for breakfast.",
    },
    {
        "id": "leafy_greens",
        "name": "Spinach, Kale & Leafy Greens",
        "category": "Fruits & Vegetables",
        "meals": ["Lunch", "Dinner"],
        "icon": "sprout",
        "accent": "emerald",
        "benefits": "Provide folate, lutein, vitamin K, and natural nitrates associated with healthy cerebral blood flow.",
        "serving": "1–2 cups raw greens or 1/2 cup cooked",
        "meal_idea": "Toss spinach into a lunchtime grain bowl or sauté lightly with garlic for dinner.",
    },
    {
        "id": "broccoli",
        "name": "Broccoli & Cruciferous Vegetables",
        "category": "Fruits & Vegetables",
        "meals": ["Lunch", "Dinner"],
        "icon": "leaf",
        "accent": "emerald",
        "benefits": "Source of vitamin C, vitamin K, fiber, and glucosinolates that support general cellular health.",
        "serving": "1 cup steamed or roasted florets",
        "meal_idea": "Roast with olive oil and lemon alongside baked salmon or lentils.",
    },
    {
        "id": "avocado",
        "name": "Avocado",
        "category": "Fruits & Vegetables",
        "meals": ["Breakfast", "Lunch", "Snack"],
        "icon": "salad",
        "accent": "teal",
        "benefits": "Monounsaturated fats and potassium help support healthy blood pressure and vascular circulation.",
        "serving": "1/4 to 1/2 medium avocado",
        "meal_idea": "Mash onto whole-grain toast with poached egg or slice over salads.",
    },
    {
        "id": "walnuts",
        "name": "Walnuts",
        "category": "Nuts & Seeds",
        "meals": ["Breakfast", "Snack"],
        "icon": "nut",
        "accent": "amber",
        "benefits": "Provide plant-based ALA omega-3 fatty acids and vitamin E to support neuronal membrane health.",
        "serving": "1 small handful (approx. 28 g / 7–10 halves)",
        "meal_idea": "Pair with apple slices as an afternoon snack or sprinkle over porridge.",
    },
    {
        "id": "pumpkin_seeds",
        "name": "Pumpkin & Sunflower Seeds",
        "category": "Nuts & Seeds",
        "meals": ["Breakfast", "Lunch", "Snack"],
        "icon": "sparkles",
        "accent": "amber",
        "benefits": "Dense source of magnesium, zinc, and iron involved in nerve signaling and energy metabolism.",
        "serving": "1–2 tablespoons unsalted seeds",
        "meal_idea": "Sprinkle toasted seeds over roasted vegetable soup or yogurt.",
    },
    {
        "id": "chia_flax",
        "name": "Chia & Ground Flaxseeds",
        "category": "Nuts & Seeds",
        "meals": ["Breakfast", "Snack"],
        "icon": "wheat",
        "accent": "cyan",
        "benefits": "Deliver soluble fiber and plant omega-3s that help maintain steady energy and gut-brain balance.",
        "serving": "1 tablespoon daily with plenty of fluid",
        "meal_idea": "Stir into overnight oats or smoothies.",
    },
    {
        "id": "oats",
        "name": "Rolled & Steel-Cut Oats",
        "category": "Whole Grains",
        "meals": ["Breakfast"],
        "icon": "wheat",
        "accent": "amber",
        "benefits": "Complex carbohydrates with beta-glucan fiber provide steady glucose delivery for focus and energy.",
        "serving": "1/2 cup dry oats cooked",
        "meal_idea": "Simmer with milk or soy milk, topped with berries and walnuts.",
    },
    {
        "id": "quinoa",
        "name": "Quinoa & Brown Rice",
        "category": "Whole Grains",
        "meals": ["Lunch", "Dinner"],
        "icon": "utensils",
        "accent": "amber",
        "benefits": "Supply B-vitamins, magnesium, and complete plant amino acids without sharp blood-sugar spikes.",
        "serving": "1/2 to 1 cup cooked grain",
        "meal_idea": "Build a dinner bowl with quinoa, steamed greens, chickpeas, and olive oil.",
    },
    {
        "id": "eggs",
        "name": "Eggs",
        "category": "Protein-Rich Foods",
        "meals": ["Breakfast", "Lunch"],
        "icon": "egg",
        "accent": "amber",
        "benefits": "Natural source of choline (a precursor for the neurotransmitter acetylcholine), B12, and complete protein.",
        "serving": "1–2 whole eggs",
        "meal_idea": "Soft-scramble with spinach and cherry tomatoes on whole-grain toast.",
    },
    {
        "id": "lentils",
        "name": "Lentils, Chickpeas & Beans",
        "category": "Protein-Rich Foods",
        "meals": ["Lunch", "Dinner", "Snack"],
        "icon": "soup",
        "accent": "emerald",
        "benefits": "Provide plant protein, folate, iron, and prebiotic fiber supporting steady daily vitality.",
        "serving": "1/2 to 1 cup cooked legumes",
        "meal_idea": "Simmer red lentils with turmeric and vegetables for a nourishing lunch soup.",
    },
    {
        "id": "greek_yogurt",
        "name": "Plain Greek Yogurt or Fortified Soy Yogurt",
        "category": "Protein-Rich Foods",
        "meals": ["Breakfast", "Snack"],
        "icon": "milk",
        "accent": "cyan",
        "benefits": "Supplies high-quality protein, calcium, B-vitamins, and live cultures supporting the gut-brain axis.",
        "serving": "3/4 cup plain unsweetened yogurt",
        "meal_idea": "Top with blueberries, chia seeds, and a drizzle of cinnamon.",
    },
    {
        "id": "salmon",
        "name": "Salmon, Sardines & Mackerel",
        "category": "Fish & Healthy Fats",
        "meals": ["Lunch", "Dinner"],
        "icon": "fish",
        "accent": "cyan",
        "benefits": "Rich in marine EPA and DHA omega-3 fatty acids, key structural lipids in brain cell membranes.",
        "serving": "2 servings of fatty fish per week (approx. 100–120 g each)",
        "meal_idea": "Bake herb-crusted salmon with roasted broccoli and brown rice.",
    },
    {
        "id": "olive_oil",
        "name": "Extra Virgin Olive Oil",
        "category": "Fish & Healthy Fats",
        "meals": ["Lunch", "Dinner"],
        "icon": "droplets",
        "accent": "emerald",
        "benefits": "Contains monounsaturated fats and oleocanthal polyphenols that support cardiovascular and vascular wellness.",
        "serving": "1–2 tablespoons daily for dressings or gentle cooking",
        "meal_idea": "Whisk with lemon juice and oregano over a leafy green salad.",
    },
    {
        "id": "water_herbal",
        "name": "Plain Water & Unsweetened Herbal Infusions",
        "category": "Hydration",
        "meals": ["Breakfast", "Lunch", "Dinner", "Snack"],
        "icon": "glass-water",
        "accent": "blue",
        "benefits": "Even mild dehydration can worsen fatigue, tension headaches, and concentration; steady fluids support circulation.",
        "serving": "Steady sips throughout the day (typically ~6–8 glasses unless fluid-restricted)",
        "meal_idea": "Keep a refillable glass at your desk or infuse water with cucumber and mint.",
    },
    {
        "id": "green_tea",
        "name": "Green Tea & Water-Rich Produce",
        "category": "Hydration",
        "meals": ["Breakfast", "Snack"],
        "icon": "cup-soda",
        "accent": "teal",
        "benefits": "Green tea pairs mild hydration with L-theanine and catechins; cucumber, oranges, and melon add fluid naturally.",
        "serving": "1–2 cups early in the day (mindful of caffeine before sleep)",
        "meal_idea": "Enjoy warm green tea mid-morning alongside a handful of walnuts.",
    },
]

MEAL_SUGGESTIONS = [
    {
        "meal": "Breakfast",
        "title": "Berry & Walnut Brain-Fuel Oats",
        "items": ["Rolled oats cooked in milk or soy milk", "1/2 cup blueberries", "1 tbsp chia seeds + chopped walnuts", "Glass of water or green tea"],
        "focus": "Steady morning glucose, fiber, and omega-3s.",
    },
    {
        "meal": "Lunch",
        "title": "Mediterranean Greens & Protein Bowl",
        "items": ["Baby spinach & mixed greens", "Quinoa or brown rice base", "Grilled salmon, eggs, or spiced chickpeas", "Extra virgin olive oil & lemon dressing"],
        "focus": "Folate, healthy fats, and sustained afternoon clarity.",
    },
    {
        "meal": "Dinner",
        "title": "Herb-Baked Fish & Roasted Crucifers",
        "items": ["Baked salmon or lentil-vegetable stew", "Roasted broccoli, carrots, and bell peppers", "Side of whole-grain couscous or sweet potato", "Chamomile or peppermint herbal tea"],
        "focus": "Anti-inflammatory whole foods and light evening digestion.",
    },
    {
        "meal": "Snack",
        "title": "Hydrating Crunch & Seed Mix",
        "items": ["Plain yogurt or sliced apple", "1 handful walnuts & pumpkin seeds", "Cucumber slices or fresh citrus", "Full glass of water"],
        "focus": "Magnesium, protein, and hydration without sugar crashes.",
    },
]

HYDRATION_GUIDES = [
    {
        "title": "Steady Pacing",
        "detail": "Sip water regularly across waking hours rather than drinking large amounts all at once.",
    },
    {
        "title": "Watch Subtle Cues",
        "detail": "Dry mouth, sluggish focus, dark urine, or mild afternoon headaches can signal a need for fluids.",
    },
    {
        "title": "Hydrating Foods Count",
        "detail": "Soups, berries, cucumbers, tomatoes, and leafy greens contribute meaningfully to daily fluid intake.",
    },
    {
        "title": "Personal Medical Limits",
        "detail": "Individuals with heart, kidney, or specific neurological/endocrine conditions should follow their doctor's fluid targets.",
    },
]

SPECIALISTS = [
    {
        "id": "neurologist",
        "title": "Neurologist",
        "osm_query": "neurologist",
        "badge": "Medical Brain & Nerve Care",
        "accent": "blue",
        "role": (
            "A medical doctor specialized in diagnosing and non-surgically managing disorders "
            "of the brain, spinal cord, peripheral nerves, and muscles."
        ),
        "when_to_consult": [
            "Persistent, new, or progressively worsening headaches",
            "Seizures, fainting spells, or unexplained blackouts",
            "Changes in balance, coordination, numbness, or muscle weakness",
            "Memory, speech, or unexplained vision changes",
        ],
        "prep_tips": [
            "Keep a dated symptom diary noting triggers, duration, and severity.",
            "Bring all current medications, supplements, and prior lab or MRI/CT files.",
            "Note any family history of neurological conditions.",
        ],
    },
    {
        "id": "neurosurgeon",
        "title": "Neurosurgeon",
        "osm_query": "neurosurgeon",
        "badge": "Surgical Evaluation",
        "accent": "violet",
        "role": (
            "A surgical specialist trained to evaluate and perform operative or minimally "
            "invasive procedures on the brain, skull base, and spine when indicated."
        ),
        "when_to_consult": [
            "Imaging (MRI or CT) reveals a mass, lesion, or structural compression",
            "A neurologist or physician refers you for surgical opinion or biopsy review",
            "Evaluating treatment options such as stereotactic radiosurgery or resection",
        ],
        "prep_tips": [
            "Bring original DICOM/CD MRI scans and the written radiologist report.",
            "Ask a family member or trusted person to join the visit to help take notes.",
            "Prepare questions on observation ('watchful waiting') vs. intervention risks.",
        ],
    },
    {
        "id": "neuro_oncologist",
        "title": "Neuro-oncologist",
        "osm_query": "oncologist",
        "badge": "Brain Tumor Oncology",
        "accent": "magenta",
        "role": (
            "A specialist who focuses on medical management of primary brain tumors and "
            "neurological complications of cancer, coordinating multidisciplinary care."
        ),
        "when_to_consult": [
            "After confirmation of a brain or spinal tumor requiring coordinated therapy",
            "To discuss targeted therapies, chemotherapy, clinical trials, or symptom control",
            "For long-term monitoring and follow-up imaging schedules",
        ],
        "prep_tips": [
            "Bring pathology reports, surgical summaries, and recent blood work.",
            "List any new neurological symptoms or medication side effects since diagnosis.",
            "Ask about supportive care, rehabilitation, and second-opinion pathways.",
        ],
    },
    {
        "id": "radiologist",
        "title": "Radiologist / Neuroradiologist",
        "osm_query": "radiology",
        "badge": "Diagnostic Imaging",
        "accent": "cyan",
        "role": (
            "A physician specialized in interpreting MRI, CT, PET, and X-ray scans—neuroradiologists "
            "focus specifically on brain, head, neck, and spine imaging."
        ),
        "when_to_consult": [
            "When your physician orders an MRI or CT scan for neurological evaluation",
            "When comparing current scans against prior baseline imaging",
            "When requesting a specialist second-read of complex brain MRI findings",
        ],
        "prep_tips": [
            "Inform the imaging center of any implants, pacemakers, metal fragments, or claustrophobia.",
            "Verify whether contrast dye is ordered and share any kidney history or allergies.",
            "Request copies of both the written report and digital scan files for your doctors.",
        ],
    },
    {
        "id": "general_physician",
        "title": "General Physician / Primary Care",
        "osm_query": "physician",
        "badge": "First-Line Evaluation",
        "accent": "emerald",
        "role": (
            "Your primary healthcare doctor who evaluates initial symptoms, checks vital signs "
            "and blood work, rules out common causes, and coordinates specialist referrals."
        ),
        "when_to_consult": [
            "First step for new mild-to-moderate headaches, fatigue, dizziness, or sleep disruption",
            "Routine health checks, blood pressure monitoring, and preventive screenings",
            "Coordinating referrals to neurology or diagnostic imaging when needed",
        ],
        "prep_tips": [
            "Summarize your top 2–3 concerns clearly at the start of the visit.",
            "Bring a list of all prescriptions, over-the-counter pain relievers, and sleep aids.",
            "Ask what red-flag symptoms should prompt urgent re-evaluation.",
        ],
    },
]

EXERCISES = [
    {
        "key": "walking",
        "name": "Mindful Steady Walking",
        "category": "Walking",
        "duration_minutes": 20,
        "duration_label": "15–25 min",
        "difficulty": "Gentle",
        "svg": "walking",
        "instructions": [
            "Choose a flat, well-lit indoor hallway, park path, or treadmill with handrails.",
            "Start with 3 minutes at an easy pace to warm up your joints and breathing.",
            "Walk at a conversational pace (you can speak comfortably without gasping) for 10–20 minutes.",
            "Cool down with 2 minutes of slower strolling and gentle ankle rolls.",
        ],
        "benefits": "Supports cardiovascular circulation, mood balance, gentle endurance, and daytime alertness.",
        "adaptations": "Split into two 10-minute walks if fatigued, or walk with a companion or walking poles for extra stability.",
        "safety": "Stop immediately if you feel dizzy, lightheaded, unsteady, or experience visual blurring.",
    },
    {
        "key": "stretching",
        "name": "Neck, Shoulder & Spine Light Stretching",
        "category": "Light Stretching",
        "duration_minutes": 10,
        "duration_label": "10 min",
        "difficulty": "Gentle",
        "svg": "stretching",
        "instructions": [
            "Sit tall on a sturdy chair with feet flat on the floor.",
            "Slowly roll shoulders backward 5 times, then relax them away from your ears.",
            "Gently tilt your right ear toward your right shoulder (no forcing), hold 15 seconds, then switch sides.",
            "Interlace fingers and reach forward softly to open the upper back for 15 seconds.",
        ],
        "benefits": "Relieves posture-related neck and shoulder tightness that frequently contributes to tension headaches.",
        "adaptations": "Keep movements small and pain-free; avoid extreme neck hyperextension (tilting head far back).",
        "safety": "Avoid jerky movements. Discontinue if stretching triggers tingling, vertigo, or sharp pain.",
    },
    {
        "key": "yoga",
        "name": "Restorative Gentle Yoga",
        "category": "Yoga",
        "duration_minutes": 15,
        "duration_label": "15 min",
        "difficulty": "Easy",
        "svg": "yoga",
        "instructions": [
            "Begin seated comfortably or in a chair with a neutral, relaxed spine.",
            "Flow slowly through seated Cat-Cow (arch and round the spine gently with each breath) for 6 cycles.",
            "Practice a gentle seated side-stretch, lifting one arm overhead only as far as comfortable.",
            "Finish with 3 minutes of quiet seated stillness or supported reclined rest.",
        ],
        "benefits": "Promotes mind-body awareness, gentle joint mobility, and nervous system down-regulation.",
        "adaptations": "Perform entirely from a chair if floor transitions or balance feel uncertain; skip inversions (head-down poses).",
        "safety": "Avoid headstands, deep forward folds, or breath-holding if you have headaches, high intracranial pressure concerns, or dizziness.",
    },
    {
        "key": "breathing",
        "name": "Box & Diaphragmatic Breathing",
        "category": "Breathing Exercises",
        "duration_minutes": 8,
        "duration_label": "5–10 min",
        "difficulty": "Gentle",
        "svg": "breathing",
        "instructions": [
            "Sit or lie comfortably with one hand resting lightly on your belly.",
            "Inhale smoothly through your nose for 4 seconds, feeling your belly gently rise.",
            "Pause comfortably for 2–4 seconds without straining, then exhale slowly through your mouth for 4–6 seconds.",
            "Repeat for 6 to 10 unhurried cycles at your own pace.",
        ],
        "benefits": "Helps calm stress responses, lower elevated heart rate, and ease pre-appointment or scan anxiety.",
        "adaptations": "Skip breath holds if holding feels uncomfortable—simply use a smooth 4-second inhale and 6-second exhale.",
        "safety": "Return to normal breathing immediately if you feel lightheaded from breathing too deeply or quickly.",
    },
    {
        "key": "low_impact",
        "name": "Low-Impact Seated & Balance-Safe Strength",
        "category": "Low-Impact Exercises",
        "duration_minutes": 15,
        "duration_label": "12–15 min",
        "difficulty": "Easy",
        "svg": "low_impact",
        "instructions": [
            "Sit near the front edge of a sturdy, non-rolling chair with back support nearby.",
            "Perform 20 seconds of slow seated marching (alternating knee lifts), resting 15 seconds.",
            "Do 8–10 controlled heel-and-toe raises while seated to encourage lower-leg circulation.",
            "Finish with 8 slow arm raises (no weights or light water bottles) to shoulder height.",
        ],
        "benefits": "Maintains gentle muscle engagement and leg circulation without joint impact or fall risk.",
        "adaptations": "Reduce repetitions or perform only upper-body or lower-body segments depending on daily energy.",
        "safety": "Avoid standing balance drills without support if you experience coordination changes or weakness.",
    },
    {
        "key": "relaxation",
        "name": "Progressive Muscle Relaxation",
        "category": "Relaxation Exercises",
        "duration_minutes": 12,
        "duration_label": "10–15 min",
        "difficulty": "Gentle",
        "svg": "relaxation",
        "instructions": [
            "Lie down or recline comfortably in a quiet, dimly lit room.",
            "Starting at your feet, gently curl your toes for 4 seconds, then completely release tension for 10 seconds.",
            "Move upward slowly—calves, hands, shoulders, and jaw (unclench teeth and soften forehead).",
            "Notice the contrast between tension and warmth as each muscle group settles.",
        ],
        "benefits": "Reduces physical stress load, jaw clenching, and evening restlessness before sleep.",
        "adaptations": "Use gentle mental visualization (imagining warmth) instead of tensing muscles if you have soreness or spasticity.",
        "safety": "Move slowly when standing afterward to prevent sudden posture-related lightheadedness.",
    },
]

HABITS = [
    {
        "key": "sleep",
        "name": "Adequate Restorative Sleep",
        "target": "7–9 hours / consistent bedtime",
        "icon": "moon",
        "summary": "Consistent sleep supports memory consolidation, mood regulation, and metabolic clearance.",
    },
    {
        "key": "activity",
        "name": "Regular Physical Activity",
        "target": "20–30 min gentle or moderate movement",
        "icon": "footprints",
        "summary": "Routine movement supports blood vessel health, endurance, and stress resilience.",
    },
    {
        "key": "nutrition",
        "name": "Balanced Brain-Healthy Nutrition",
        "target": "Whole foods, colorful produce & healthy fats",
        "icon": "apple",
        "summary": "Nutrient-dense meals provide antioxidants, B-vitamins, and steady energy.",
    },
    {
        "key": "hydration",
        "name": "Proper Daily Hydration",
        "target": "Steady water intake through the day",
        "icon": "droplets",
        "summary": "Staying hydrated helps avoid mild dehydration headaches and daytime fatigue.",
    },
    {
        "key": "stress",
        "name": "Stress Management & Mindfulness",
        "target": "5–15 min breathing, quiet time, or journaling",
        "icon": "wind",
        "summary": "Calming daily pauses ease chronic tension and support nervous system recovery.",
    },
    {
        "key": "no_smoking",
        "name": "Avoid Smoking & Tobacco",
        "target": "Tobacco-free day",
        "icon": "shield-check",
        "summary": "Avoiding tobacco protects blood vessels, oxygen delivery, and overall long-term health.",
    },
    {
        "key": "limit_alcohol",
        "name": "Limit Alcohol Consumption",
        "target": "Alcohol-free or strictly moderated",
        "icon": "glass-water",
        "summary": "Limiting alcohol protects sleep architecture, balance, and neurological clarity.",
    },
    {
        "key": "head_safety",
        "name": "Protect the Head from Injuries",
        "target": "Helmets, seatbelts & fall-safe spaces",
        "icon": "hard-hat",
        "summary": "Preventing concussions and trauma is one of the clearest ways to safeguard brain health.",
    },
    {
        "key": "medical_checkup",
        "name": "Regular Medical Consultation",
        "target": "Attend scheduled care or log symptom notes",
        "icon": "stethoscope",
        "summary": "Routine clinical follow-ups ensure concerning symptoms are evaluated early and accurately.",
    },
]

TIPS = [
    {
        "id": "tip_sleep_rhythm",
        "category": "Sleep",
        "title": "Anchor Your Wake-Up Time",
        "body": "Waking up within the same 30-minute window daily stabilizes circadian rhythm far more effectively than trying to catch up on weekends.",
    },
    {
        "id": "tip_sleep_screens",
        "category": "Sleep",
        "title": "Create a 30-Minute Screen Buffer",
        "body": "Dim overhead lights and step away from bright screens 30 minutes before bed to support natural evening melatonin release.",
    },
    {
        "id": "tip_sleep_caffeine",
        "category": "Sleep",
        "title": "Set an Afternoon Caffeine Cut-Off",
        "body": "Caffeine can linger for 6–8 hours; shifting to water or herbal tea after early afternoon helps deepen restorative sleep.",
    },
    {
        "id": "tip_nutr_color",
        "category": "Nutrition",
        "title": "Eat a Colorful Plant Variety",
        "body": "Deeply pigmented berries, leafy greens, and orange vegetables supply diverse phytonutrients that support healthy vascular function.",
    },
    {
        "id": "tip_nutr_omega",
        "category": "Nutrition",
        "title": "Include Omega-3 Rich Foods Weekly",
        "body": "Fatty fish like salmon or plant sources like walnuts and ground flaxseeds provide key fatty acids used in cell membranes.",
    },
    {
        "id": "tip_nutr_hydrate",
        "category": "Nutrition",
        "title": "Hydrate Before Reaching for Extra Caffeine",
        "body": "Afternoon sluggishness or mild head pressure is often linked to mild dehydration—start with a glass of water first.",
    },
    {
        "id": "tip_ex_micro",
        "category": "Exercise",
        "title": "Use 10-Minute Movement Breaks",
        "body": "Short, gentle walks after meals support steady blood sugar and cerebral circulation without exhausting your energy.",
    },
    {
        "id": "tip_ex_posture",
        "category": "Exercise",
        "title": "Reset Screen Posture Every Hour",
        "body": "Rolling your shoulders back and relaxing your jaw every 45–60 minutes helps reduce neck-strain headaches.",
    },
    {
        "id": "tip_ex_listen",
        "category": "Exercise",
        "title": "Pace Activity to Your Symptoms",
        "body": "Consistency matters more than intensity. Adapt exercises to gentle seated versions whenever balance or energy feels low.",
    },
    {
        "id": "tip_stress_exhale",
        "category": "Stress management",
        "title": "Lengthen Your Exhale",
        "body": "Making your exhale slightly longer than your inhale (such as 4 seconds in, 6 seconds out) gently signals the nervous system to unwind.",
    },
    {
        "id": "tip_stress_notes",
        "category": "Stress management",
        "title": "Write Questions Before Appointments",
        "body": "Jotting down 3 priorities before a medical visit or scan review reduces mental overload and helps you feel heard.",
    },
    {
        "id": "tip_stress_social",
        "category": "Stress management",
        "title": "Stay Connected with Trusted People",
        "body": "Regular conversation with supportive friends or family lowers isolation and helps buffer emotional strain.",
    },
    {
        "id": "tip_aware_helmet",
        "category": "Brain health awareness",
        "title": "Wear Certified Helmets Every Ride",
        "body": "Consistent helmet use during cycling, scootering, or skating remains one of the strongest ways to reduce traumatic head injury risk.",
    },
    {
        "id": "tip_aware_prevention",
        "category": "Brain health awareness",
        "title": "Separate Wellness from Tumor Myths",
        "body": "Healthy habits improve overall resilience, heart health, and quality of life—even though most brain tumors cannot currently be prevented.",
    },
    {
        "id": "tip_aware_bp",
        "category": "Brain health awareness",
        "title": "Monitor Blood Pressure Periodically",
        "body": "Healthy blood pressure protects the delicate blood vessels supplying the brain and supports long-term cognitive wellness.",
    },
    {
        "id": "tip_med_diary",
        "category": "Medical awareness",
        "title": "Keep a Simple Symptom Timeline",
        "body": "If you notice recurring headaches or vision changes, recording when they start and what helps gives your doctor clear, actionable context.",
    },
    {
        "id": "tip_med_ai",
        "category": "Medical awareness",
        "title": "Use AI Outputs Only as Research Support",
        "body": "Tools like NeuroDetect highlight imaging patterns for educational and research review—only a qualified clinician can interpret an MRI diagnosis.",
    },
    {
        "id": "tip_med_records",
        "category": "Medical awareness",
        "title": "Keep Digital Copies of Prior Scans",
        "body": "Having previous MRI or CT files ready allows radiologists and neurologists to compare subtle changes over time.",
    },
]

SYMPTOMS = [
    {
        "title": "Persistent or Worsening Headaches",
        "icon": "activity",
        "description": (
            "Headaches that steadily worsen over weeks, feel noticeably different from your usual "
            "pattern, wake you from sleep, or intensify with coughing or bending."
        ),
        "common_causes": "Tension headaches, migraines, dehydration, sinus inflammation, eye strain, or sleep deprivation.",
        "action": "Discuss new, persistent, or changing headache patterns with a general physician or neurologist.",
    },
    {
        "title": "New-Onset Seizures",
        "icon": "zap",
        "description": (
            "Sudden involuntary jerking, brief staring spells, unusual sensory sensations, "
            "or temporary loss of awareness."
        ),
        "common_causes": "Epilepsy, fever, electrolyte imbalance, sleep deprivation, medication effects, or head trauma.",
        "action": "Any first-time seizure requires prompt medical evaluation; call emergency services if a seizure lasts over 5 minutes.",
    },
    {
        "title": "Vision Changes",
        "icon": "eye",
        "description": (
            "New blurry vision, double vision (diplopia), loss of side/peripheral vision, "
            "or brief episodes of graying out."
        ),
        "common_causes": "Refractive changes, dry eyes, ocular migraine, blood sugar fluctuations, or retinal conditions.",
        "action": "Schedule prompt evaluation with an optometrist, ophthalmologist, or physician—seek urgent care for sudden vision loss.",
    },
    {
        "title": "Balance or Coordination Problems",
        "icon": "compass",
        "description": (
            "Unexplained unsteadiness while walking, frequent stumbling, difficulty with fine hand "
            "tasks, or feeling pulled to one side."
        ),
        "common_causes": "Inner-ear vertigo, low blood pressure, vitamin deficiencies, joint issues, or medication side effects.",
        "action": "Seek medical review, especially if accompanied by weakness, slurred speech, or persistent dizziness.",
    },
    {
        "title": "Unexplained Nausea or Vomiting",
        "icon": "alert-circle",
        "description": (
            "Recurring nausea or vomiting without a clear digestive cause, particularly when "
            "occurring early in the morning or alongside headaches."
        ),
        "common_causes": "Viral gastroenteritis, acid reflux, migraines, medication sensitivity, or inner-ear imbalance.",
        "action": "Consult a doctor if nausea persists beyond a few days or occurs together with neurological symptoms.",
    },
    {
        "title": "Behavior, Memory, or Personality Shifts",
        "icon": "brain",
        "description": (
            "Noticeable changes in concentration, confusion, word-finding difficulty, uncharacteristic "
            "irritability, or apathy noticed by family."
        ),
        "common_causes": "Chronic stress, poor sleep, depression, thyroid or B12 imbalance, or medication interactions.",
        "action": "Arrange a supportive medical evaluation with a primary care doctor or neurologist.",
    },
]

URGENT_SIGNS = [
    "Sudden, explosive ('thunderclap') headache unlike any previous headache",
    "First-time seizure or a seizure lasting more than 5 minutes",
    "Sudden weakness, numbness, or drooping on one side of the face or body",
    "Sudden trouble speaking, understanding speech, or severe confusion",
    "Sudden partial or complete loss of vision",
    "Difficulty breathing, unresponsiveness, or severe head trauma",
]

MYTHS_FACTS = [
    {
        "id": "mf_headache",
        "myth": "Every headache means a brain tumor.",
        "fact": (
            "Headaches have many possible causes—such as tension, migraines, dehydration, sinus "
            "congestion, or eye strain—and the vast majority are NOT caused by brain tumors."
        ),
        "context": "Doctors look for specific patterns, progression, and accompanying neurological signs rather than headache alone.",
    },
    {
        "id": "mf_diet",
        "myth": "Brain tumors can always be prevented through diet or supplements.",
        "fact": (
            "Most brain tumors have no known preventable cause. While nutritious foods support "
            "general brain and body health, no diet or supplement has been proven to prevent or cure brain tumors."
        ),
        "context": "Evidence-based nutrition complements overall wellness and medical care, never replaces clinical treatment.",
    },
    {
        "id": "mf_ai",
        "myth": "AI detection results are equivalent to a doctor's diagnosis.",
        "fact": (
            "AI-based detection tools like NeuroDetect are research or assistive aids only. A real "
            "diagnosis requires clinical history, physical examination, and review by a qualified radiologist or physician."
        ),
        "context": "AI models can miss subtle findings or flag false positives outside their training distribution.",
    },
    {
        "id": "mf_cancer",
        "myth": "All brain tumors are cancerous.",
        "fact": (
            "Many brain tumors are benign (non-cancerous), meaning they do not spread to distant organs—though "
            "they still require careful medical evaluation because space inside the skull is limited."
        ),
        "context": "Benign tumors such as many meningiomas or pituitary adenomas are often managed very differently from malignant tumors.",
    },
    {
        "id": "mf_phones",
        "myth": "Everyday mobile phone use is proven to cause brain tumors.",
        "fact": (
            "Large-scale reviews by major health organizations (including the WHO and NCI) have not "
            "established a causal link between mobile phone radiofrequency exposure and brain tumors."
        ),
        "context": "Research continues to monitor long-term trends, and using hands-free audio remains an easy personal preference.",
    },
    {
        "id": "mf_age",
        "myth": "Brain tumors only affect older adults.",
        "fact": (
            "Brain tumors can occur at any age—different tumor types appear across childhood, young "
            "adulthood, and older adulthood."
        ),
        "context": "Any persistent, unusual neurological symptom deserves thoughtful medical attention regardless of age.",
    },
    {
        "id": "mf_exercise",
        "myth": "Once diagnosed or experiencing symptoms, all physical movement must stop forever.",
        "fact": (
            "Appropriate, gentle, doctor-approved movement—such as walking or breathing exercises—often "
            "helps maintain strength, mood, and quality of life."
        ),
        "context": "Safety always comes first: check with your doctor before starting or modifying exercise if you have symptoms.",
    },
    {
        "id": "mf_single_symptom",
        "myth": "Feeling dizzy or forgetful once means something serious is growing in the brain.",
        "fact": (
            "Isolated fatigue, brief dizziness, or occasional forgetfulness are extremely common and "
            "frequently stem from poor sleep, stress, dehydration, or blood pressure shifts."
        ),
        "context": "Track whether symptoms persist or worsen over time and consult a healthcare provider for clarity.",
    },
]
