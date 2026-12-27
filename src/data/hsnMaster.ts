export interface HsnMasterRecord {
  // New keys for exact compliance
  hsn_code: string;
  description: string;
  chapter: string;
  type: 'HSN' | 'SAC';
  
  // Legacy compatibility keys for existing app features
  hsn: string;
  name: string;

  // Tax rates
  cgst: number;
  sgst: number;
  igst: number;
  cess: number;
}

export const HSN_MASTER_DATA: HsnMasterRecord[] = [
  // HSN Codes (Goods - Chapter 30, 38, 90 etc.)
  { hsn_code: '30049099', hsn: '30049099', description: 'Allopathic Tablets (Paracetamol / Analgesics)', name: 'Allopathic Tablets (Paracetamol / Analgesics)', chapter: '30', type: 'HSN', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn_code: '30041010', hsn: '30041010', description: 'Amoxicillin Formulations & Penicillin Antibiotics', name: 'Amoxicillin Formulations & Penicillin Antibiotics', chapter: '30', type: 'HSN', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn_code: '30049033', hsn: '30049033', description: 'Antihistamine Oral Cetirizine Drops & Liquids', name: 'Antihistamine Oral Cetirizine Drops & Liquids', chapter: '30', type: 'HSN', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn_code: '30049015', hsn: '30049015', description: 'Pain Relief Topical Ointments (Deep Relief Gel)', name: 'Pain Relief Topical Ointments (Deep Relief Gel)', chapter: '30', type: 'HSN', cgst: 2.5, sgst: 2.5, igst: 5, cess: 0 },
  { hsn_code: '30045020', hsn: '30045020', description: 'Multi-vitamins & Minerals Therapeutic Formulations', name: 'Multi-vitamins & Minerals Therapeutic Formulations', chapter: '30', type: 'HSN', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn_code: '30042011', hsn: '30042011', description: 'Erythromycin Pediatric Oral Suspension USP', name: 'Erythromycin Pediatric Oral Suspension USP', chapter: '30', type: 'HSN', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn_code: '30022013', hsn: '30022013', description: 'Influenza Vaccines (Inactive/Recombinant) Injection', name: 'Influenza Vaccines (Inactive/Recombinant) Injection', chapter: '30', type: 'HSN', cgst: 2.5, sgst: 2.5, igst: 5, cess: 0 },
  { hsn_code: '30022011', hsn: '30022011', description: 'Polio Vaccine Oral (Sabin Strain Live)', name: 'Polio Vaccine Oral (Sabin Strain Live)', chapter: '30', type: 'HSN', cgst: 0, sgst: 0, igst: 0, cess: 0 },
  { hsn_code: '30049011', hsn: '30049011', description: 'Ayurvedic Proprietary Medicines & Herbal Formulations', name: 'Ayurvedic Proprietary Medicines & Herbal Formulations', chapter: '30', type: 'HSN', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn_code: '30066010', hsn: '30066010', description: 'Chemical Contraceptive Preparations Based on Hormones', name: 'Chemical Contraceptive Preparations Based on Hormones', chapter: '30', type: 'HSN', cgst: 0, sgst: 0, igst: 0, cess: 0 },
  { hsn_code: '30049035', hsn: '30049035', description: 'Antidiabetic Glimiperide & Metformin Combination', name: 'Antidiabetic Glimiperide & Metformin Combination', chapter: '30', type: 'HSN', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn_code: '30049045', hsn: '30049045', description: 'Antihypertensive Amlodipine & Atenolol Tablets', name: 'Antihypertensive Amlodipine & Atenolol Tablets', chapter: '30', type: 'HSN', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  
  // Chapter 38 - Chemicals and Hygiene
  { hsn_code: '38249900', hsn: '38249900', description: 'Sanitization & Hand Hygiene Formulations (Ethanol Base)', name: 'Sanitization & Hand Hygiene Formulations (Ethanol Base)', chapter: '38', type: 'HSN', cgst: 9, sgst: 9, igst: 18, cess: 0 },
  { hsn_code: '38089400', hsn: '38089400', description: 'Disinfectants for Medical Use (Isopropyl Alcohol Base)', name: 'Disinfectants for Medical Use (Isopropyl Alcohol Base)', chapter: '38', type: 'HSN', cgst: 9, sgst: 9, igst: 18, cess: 0 },
  { hsn_code: '38085900', hsn: '38085900', description: 'Sterilizing Gas Mixtures (Ethylene Oxide)', name: 'Sterilizing Gas Mixtures (Ethylene Oxide)', chapter: '38', type: 'HSN', cgst: 9, sgst: 9, igst: 18, cess: 0 },

  // Chapter 90 - Medical Instruments and Devices
  { hsn_code: '90189019', hsn: '90189019', description: 'Digital BP Monitors & Diagnostic Oscillometric Devices', name: 'Digital BP Monitors & Diagnostic Oscillometric Devices', chapter: '90', type: 'HSN', cgst: 9, sgst: 9, igst: 18, cess: 0 },
  { hsn_code: '90183100', hsn: '90183100', description: 'Disposable Syringes, with or without Needles', name: 'Disposable Syringes, with or without Needles', chapter: '90', type: 'HSN', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn_code: '90189099', hsn: '90189099', description: 'Surgical Forceps, Scalpels & Operative Instruments', name: 'Surgical Forceps, Scalpels & Operative Instruments', chapter: '90', type: 'HSN', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn_code: '90251190', hsn: '90251190', description: 'Digital Clinical Thermometers (Non-Mercury Contact)', name: 'Digital Clinical Thermometers (Non-Mercury Contact)', chapter: '90', type: 'HSN', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn_code: '90192000', hsn: '90192000', description: 'Oxygen Therapy Apparatus & Oxygen Concentrators', name: 'Oxygen Therapy Apparatus & Oxygen Concentrators', chapter: '90', type: 'HSN', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn_code: '90185000', hsn: '90185000', description: 'Ophthalmic Diagnostic Instruments & Slit Lamps', name: 'Ophthalmic Diagnostic Instruments & Slit Lamps', chapter: '90', type: 'HSN', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn_code: '90181200', hsn: '90181200', description: 'Ultrasonic Scanning Apparatus & Ultrasound Equipment', name: 'Ultrasonic Scanning Apparatus & Ultrasound Equipment', chapter: '90', type: 'HSN', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn_code: '90181100', hsn: '90181100', description: 'Electro-cardiographs (ECG Machines / 12-Channel)', name: 'Electro-cardiographs (ECG Machines / 12-Channel)', chapter: '90', type: 'HSN', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn_code: '90221490', hsn: '90221490', description: 'X-Ray Diagnostic Imaging Apparatus (Static or Mobile)', name: 'X-Ray Diagnostic Imaging Apparatus (Static or Mobile)', chapter: '90', type: 'HSN', cgst: 6, sgst: 6, igst: 12, cess: 0 },

  // SAC Codes (Services - Chapter 99)
  { hsn_code: '998311', hsn: '998311', description: 'IT Consulting, IT Infrastructure & Technical Support Services', name: 'IT Consulting, IT Infrastructure & Technical Support Services', chapter: '99', type: 'SAC', cgst: 9, sgst: 9, igst: 18, cess: 0 },
  { hsn_code: '998313', hsn: '998313', description: 'Software Development, Custom App & Database Design Services', name: 'Software Development, Custom App & Database Design Services', chapter: '99', type: 'SAC', cgst: 9, sgst: 9, igst: 18, cess: 0 },
  { hsn_code: '999311', hsn: '999311', description: 'Hospital Services (Inpatient/Outpatient Medical Treatment)', name: 'Hospital Services (Inpatient/Outpatient Medical Treatment)', chapter: '99', type: 'SAC', cgst: 0, sgst: 0, igst: 0, cess: 0 },
  { hsn_code: '999312', hsn: '999312', description: 'Medical Practitioner Services (Consultations by Doctors)', name: 'Medical Practitioner Services (Consultations by Doctors)', chapter: '99', type: 'SAC', cgst: 0, sgst: 0, igst: 0, cess: 0 },
  { hsn_code: '999319', hsn: '999319', description: 'Allied Healthcare Services (Physiotherapy, Home Nursing)', name: 'Allied Healthcare Services (Physiotherapy, Home Nursing)', chapter: '99', type: 'SAC', cgst: 0, sgst: 0, igst: 0, cess: 0 },
  { hsn_code: '998591', hsn: '998591', description: 'Pharmacy Management & Specialized Medical Billing Services', name: 'Pharmacy Management & Specialized Medical Billing Services', chapter: '99', type: 'SAC', cgst: 9, sgst: 9, igst: 18, cess: 0 },
  { hsn_code: '998211', hsn: '998211', description: 'Legal Advisory, Representation & Regulatory Compliance Services', name: 'Legal Advisory, Representation & Regulatory Compliance Services', chapter: '99', type: 'SAC', cgst: 9, sgst: 9, igst: 18, cess: 0 },
  { hsn_code: '997112', hsn: '997112', description: 'Banking, Financial Transactions & Processing Services', name: 'Banking, Financial Transactions & Processing Services', chapter: '99', type: 'SAC', cgst: 9, sgst: 9, igst: 18, cess: 0 },
  { hsn_code: '998818', hsn: '998818', description: 'Contract Manufacturing Services of Pharmaceutical Products', name: 'Contract Manufacturing Services of Pharmaceutical Products', chapter: '99', type: 'SAC', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn_code: '999249', hsn: '999249', description: 'Medical Training and Continuous Education/Seminars', name: 'Medical Training and Continuous Education/Seminars', chapter: '99', type: 'SAC', cgst: 9, sgst: 9, igst: 18, cess: 0 },
  { hsn_code: '998619', hsn: '998619', description: 'Allied Agricultural Support & Medicinal Plant Cultivation Support', name: 'Allied Agricultural Support & Medicinal Plant Cultivation Support', chapter: '99', type: 'SAC', cgst: 0, sgst: 0, igst: 0, cess: 0 },
  { hsn_code: '999314', hsn: '999314', description: 'Ambulance Services and Medical Emergency Transport', name: 'Ambulance Services and Medical Emergency Transport', chapter: '99', type: 'SAC', cgst: 0, sgst: 0, igst: 0, cess: 0 },
  { hsn_code: '998314', hsn: '998314', description: 'Website Design, Web Hosting & Cloud Server Rental Services', name: 'Website Design, Web Hosting & Cloud Server Rental Services', chapter: '99', type: 'SAC', cgst: 9, sgst: 9, igst: 18, cess: 0 },
  { hsn_code: '998599', hsn: '998599', description: 'General Healthcare Facility Cleaning & Disinfection Services', name: 'General Healthcare Facility Cleaning & Disinfection Services', chapter: '99', type: 'SAC', cgst: 9, sgst: 9, igst: 18, cess: 0 },
  { hsn_code: '998715', hsn: '998715', description: 'Repair and Calibration Services of Sophisticated Medical Devices', name: 'Repair and Calibration Services of Sophisticated Medical Devices', chapter: '99', type: 'SAC', cgst: 9, sgst: 9, igst: 18, cess: 0 }
];
