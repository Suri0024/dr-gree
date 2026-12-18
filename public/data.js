/* Static content for Dr Gree. Editable defaults are copied into saved state on first launch. */
window.DG_DATA = {
  exams: [
    { id: 'oph', name: 'Ophthalmology Theory', short: 'Ophthalmology', subject: 'Ophthalmology', date: '2026-12-28', icon: '👁️',
      topics: ['Cornea & conjunctiva', 'Glaucoma', 'Cataract'] },
    { id: 'ent', name: 'Oto-Rhino-Laryngology (ENT)', short: 'ENT', subject: 'ENT', date: '2026-12-30', icon: '👂',
      topics: ['Ear – otitis media', 'Nose & paranasal sinuses', 'Larynx'] },
    { id: 'med1', name: 'General Medicine Paper I', short: 'Medicine I', subject: 'General Medicine', date: '2027-01-02', icon: '🩺',
      topics: ['Cardiology', 'Respiratory system', 'Gastroenterology'] },
    { id: 'med2', name: 'General Medicine Paper II', short: 'Medicine II', subject: 'General Medicine', date: '2027-01-04', icon: '🩺',
      topics: ['Nephrology', 'Endocrinology', 'Neurology'] },
    { id: 'surg1', name: 'General Surgery + Orthopaedics Paper I', short: 'Surgery I', subject: 'Surgery & Ortho', date: '2027-01-06', icon: '🦴',
      topics: ['Trauma & shock', 'Thyroid & breast', 'Fractures – general principles'] },
    { id: 'surg2', name: 'General Surgery + Orthopaedics Paper II', short: 'Surgery II', subject: 'Surgery & Ortho', date: '2027-01-08', icon: '🦴',
      topics: ['Hernia & abdominal wall', 'Hepatobiliary system', 'Bone tumours'] },
    { id: 'obg1', name: 'Obstetrics & Gynaecology Paper I', short: 'OBG I', subject: 'OBG', date: '2027-01-11', icon: '🌷',
      topics: ['Antenatal care', 'Normal labour', 'Hypertensive disorders of pregnancy'] },
    { id: 'obg2', name: 'Obstetrics & Gynaecology Paper II', short: 'OBG II', subject: 'OBG', date: '2027-01-18', icon: '🌷',
      topics: ['Menstrual disorders', 'Fibroids', 'Contraception'] },
    { id: 'paed', name: 'Paediatrics Theory', short: 'Paediatrics', subject: 'Paediatrics', date: '2027-01-20', icon: '👶',
      topics: ['Growth & development', 'Neonatology', 'Immunisation'] },
  ],
  examStart: [10, 0],   // 10:00 AM
  examEnd: [13, 0],     // 1:00 PM
  reporting: '9:15 AM',

  subjects: ['Ophthalmology', 'ENT', 'General Medicine', 'Surgery & Ortho', 'OBG', 'Paediatrics', 'General'],

  quotes: [
    'Consistency is more powerful than a perfect plan.',
    'Focus today for the doctor you want to become.',
    'Small steps every day add up to big results.',
    'You don’t have to be perfect, just keep going.',
    'Every page you read is a patient you’ll help one day.',
    'Progress, not perfection.',
    'Be proud of how far you’ve come, Doctor.',
    'One topic at a time. One day at a time.',
    'Rest is part of studying too. Breathe, then begin.',
    'Future Dr. Gree is cheering for you!',
    'Your hard work is quietly blooming.',
    'Believe in your preparation. You know more than you think.',
    'Slow progress is still progress.',
    'Today’s effort is tomorrow’s confidence.',
    'Drink water, take a breath, open the book. You’ve got this.',
    'A calm mind remembers more.',
    'You were made for this white coat.',
    'Even 25 focused minutes make a difference.',
    'Kind to yourself, steady with your goals.',
    'Little by little, a little becomes a lot.',
  ],

  catMessages: [
    'Mrow! I’m so proud of you, Doctor! 🐾',
    'Purr-fect focus! Can I sit on your notes now? 😺',
    'You studied, I napped. Teamwork! 💤',
    'Meow meow = “one more step towards your dream!” 🌸',
    'I saved you a warm spot on the books. Great job! 📚',
    'Paws up! Another star for my favourite doctor ⭐',
    'Remember to drink water, hooman. 💧',
    'Slow blink = I love you and I believe in you 😽',
  ],

  cheers: [
    'You did it, Doctor!',
    'One more step towards your dream!',
    'Proud of you!',
    'Your garden is growing!',
    'That’s the spirit, Dr. Gree!',
  ],

  milestones: [
    { n: 5, title: 'Little Sprout', emoji: '🌱', msg: '5 sessions! Your study garden has started to grow.' },
    { n: 10, title: 'Blooming Scholar', emoji: '🌸', msg: '10 sessions! Look at you bloom, Doctor!' },
    { n: 25, title: 'Garden Keeper', emoji: '🌷', msg: '25 sessions! Such beautiful consistency.' },
    { n: 50, title: 'Cherry Blossom Tree', emoji: '🌳', msg: '50 sessions! A whole tree of hard work. Amazing!' },
  ],

  streakBadges: [
    { n: 3, title: '3-day bouquet', emoji: '💐' },
    { n: 7, title: 'Week of wonder', emoji: '🌼' },
    { n: 14, title: 'Fortnight flower crown', emoji: '👑' },
  ],

  gardenStages: [
    { n: 0, name: 'Seed', emoji: '🟤' },
    { n: 1, name: 'Seed', emoji: '🌰' },
    { n: 5, name: 'Sprout', emoji: '🌱' },
    { n: 15, name: 'Plant', emoji: '🪴' },
    { n: 30, name: 'Bloom', emoji: '🌸' },
    { n: 50, name: 'Tree', emoji: '🌳' },
  ],

  routine: [
    { id: 'wake', time: '5:45 AM', label: 'Wake up, sleepyhead', emoji: '⏰' },
    { id: 'water', label: 'Drink a glass of water', emoji: '💧' },
    { id: 'fresh', label: 'Freshen up', emoji: '🫧' },
    { id: 'goal', label: 'Set today’s study goal', emoji: '🎯' },
    { id: 'first', label: 'Start first study session', emoji: '📖' },
  ],
};
