/** Textes médicaux en anglais, par clé d'app (voir `LabConfig`). */
export const LAB_CATEGORIES_EN: Record<string, string> = {
  Hématologie: "Hematology",
  "Biochimie & Enzymologie": "Biochemistry & Enzymology",
  Vitamines: "Vitamins",
  "Autres Marqueurs": "Other Markers",
};

export const LAB_NAMES_EN: Record<string, string> = {
  Hématies: "Red blood cells",
  Hémoglobine: "Hemoglobin",
  Hématocrite: "Hematocrit",
  VGM: "MCV",
  TCMH: "MCH",
  CCMH: "MCHC",
  Leucocytes: "White blood cells",
  "Polynucléaires neutrophiles": "Neutrophils",
  "Polynucléaires éosinophiles": "Eosinophils",
  "Polynucléaires basophiles": "Basophils",
  Lymphocytes: "Lymphocytes",
  Monocytes: "Monocytes",
  Plaquettes: "Platelets",
  "Protéine C Reactive": "C-reactive protein",
  Ferritine: "Ferritin",
  "Vitamine B9": "Vitamin B9",
  "Vitamine B12": "Vitamin B12",
  Glycémie: "Blood glucose",
  "Hémoglobine Glyquée": "Glycated hemoglobin",
  "Cholestérol HDL": "HDL cholesterol",
  "Cholestérol LDL": "LDL cholesterol",
  Triglycérides: "Triglycerides",
  "Transaminases TGO": "AST (SGOT)",
  "Transaminases TGP": "ALT (SGPT)",
  "Gamma GT": "Gamma GT",
  "Score de fibrose hépatique": "Liver fibrosis score",
  TSH: "TSH",
};

export const LAB_EXPLANATIONS_EN: Record<string, string> = {
  Hématies:
    "Red blood cells carry oxygen from the lungs to the tissues. Their number is crucial for supplying oxygen throughout the body. Low levels may indicate anemia, bleeding or nutritional deficiencies, while high levels may suggest dehydration, lung disease or certain bone marrow disorders.",
  Hémoglobine:
    "Hemoglobin is the iron-rich protein in red blood cells that binds oxygen in the lungs and carries it to the tissues. It plays an essential role in cellular energy production and in maintaining vital functions. Low hemoglobin (anemia) can cause fatigue, pallor and shortness of breath, while high hemoglobin may be linked to heart or lung problems, or to dehydration.",
  Hématocrite:
    "Hematocrit is the percentage of blood volume taken up by red blood cells. It helps assess hydration and oxygen-carrying capacity, and diagnose different types of anemia. A low hematocrit may indicate anemia or overhydration, while a high hematocrit may point to dehydration, polycythemia or heart and lung disease.",
  VGM: "Mean corpuscular volume (MCV) measures the average size of red blood cells. It is a key parameter for classifying anemias: microcytic (small cells, often linked to iron deficiency), normocytic (normal size) or macrocytic (large cells, often associated with vitamin B9 or B12 deficiency). MCV helps guide the diagnosis and identify the underlying causes of blood disorders.",
  TCMH: "Mean corpuscular hemoglobin (MCH) measures the average amount of hemoglobin in each red blood cell. It is useful for assessing how well red blood cells can carry oxygen. A low MCH may indicate iron deficiency or thalassemia, while a high MCH may be seen in some macrocytic anemias or after exposure to certain toxins.",
  CCMH: "Mean corpuscular hemoglobin concentration (MCHC) measures the average concentration of hemoglobin in a given volume of red blood cells. It helps characterize anemias and assess how efficiently oxygen is carried. A low MCHC may be seen in hypochromic anemias (iron deficiency), while a high MCHC is rare but may be linked to conditions such as hereditary spherocytosis.",
  Leucocytes:
    "White blood cells, or leukocytes, are the body's defense system against infections and foreign bodies. They play a central role in innate and adaptive immunity. An increase (leukocytosis) generally indicates a bacterial infection, inflammation, physiological stress or certain cancers, while a decrease (leukopenia) may be linked to certain viral infections, autoimmune diseases or immunosuppressive drugs.",
  "Polynucléaires neutrophiles":
    "Neutrophils are the most abundant type of white blood cell. They are the first line of defense against bacterial infections and actively take part in the phagocytosis of microorganisms. An increase (neutrophilia) is typically seen in bacterial infections, acute inflammation or stress, while a decrease (neutropenia) may be linked to certain viral infections, autoimmune diseases or drug side effects.",
  "Polynucléaires éosinophiles":
    "Eosinophils are white blood cells mainly involved in allergic reactions and defense against parasites. They release substances that fight infections but can also damage tissue during prolonged allergic reactions. A high level (eosinophilia) is common in allergies, asthma, parasitic infections and certain autoimmune diseases, while a low level is less clinically significant.",
  "Polynucléaires basophiles":
    "Basophils are the least numerous white blood cells in the bloodstream. They contain histamine-rich granules and play a role in inflammatory and allergic reactions and in the immune response to certain parasites. An increase (basophilia) may be seen in severe allergic reactions, myeloproliferative disorders and certain leukemias, while a decrease is rarely clinically significant.",
  Lymphocytes:
    "Lymphocytes are white blood cells essential to the adaptive immune system. They include T lymphocytes (cellular immunity), B lymphocytes (antibody production) and NK (natural killer) cells. They specifically recognize pathogens, produce antibodies and destroy infected or cancerous cells. Lymphocytosis (an increase) may indicate viral infections, certain leukemias or autoimmune diseases, while lymphopenia (a decrease) may be linked to severe infections, immunodeficiency or certain drug treatments.",
  Monocytes:
    "Monocytes are large white blood cells that circulate in the blood before migrating into tissues, where they become macrophages. They play a crucial role in the phagocytosis of microorganisms, the removal of dead cells and the presentation of antigens to lymphocytes. An increase (monocytosis) may indicate chronic infections, inflammatory or autoimmune diseases, or certain cancers, while a decrease is rarely clinically significant.",
  Plaquettes:
    "Platelets (or thrombocytes) are cell fragments essential to blood clotting and vascular repair. They adhere to the walls of damaged vessels and aggregate to form an initial platelet plug. Thrombocytopenia (a decrease) raises the risk of bleeding and may be caused by infections, autoimmune diseases or certain drugs. Thrombocytosis (an increase) may raise the risk of thrombosis and can be reactive (inflammation, infection) or primary (myeloproliferative disorders).",
  "Protéine C Reactive":
    "C-reactive protein (CRP) is an inflammatory marker produced by the liver in response to pro-inflammatory cytokine signals. It helps activate complement and eliminate pathogens. Its level rises quickly during bacterial infections, acute inflammation, tissue trauma or after surgery. CRP is used to monitor inflammatory diseases, detect infections and assess cardiovascular risk (high-sensitivity form). Normal values suggest the absence of significant systemic inflammation.",
  Ferritine:
    "Ferritin is the body's main iron storage protein, found mainly in the liver, spleen and bone marrow. Its blood level reflects the body's iron stores and is also a marker of inflammation. Low ferritin generally indicates iron deficiency, while high ferritin may be linked to iron overload (hemochromatosis), inflammation, certain liver diseases, metabolic syndromes or cancers. Interpretation must take into account the clinical context and the other iron parameters.",
  "Vitamine B9":
    "Vitamin B9 (folic acid or folate) is a water-soluble vitamin essential for DNA synthesis, cell division and amino acid metabolism. It plays a crucial role in red blood cell formation, fetal neurological development and the prevention of neural tube defects. A deficiency can lead to megaloblastic anemia, neurological disorders, a higher risk of birth defects and potentially cardiovascular disease. Needs are higher during pregnancy and breastfeeding, and in people with intestinal malabsorption.",
  "Vitamine B12":
    "Vitamin B12 (cobalamin) is essential for neurological function, DNA synthesis and red blood cell formation. It requires gastric intrinsic factor to be absorbed in the intestine. A deficiency can cause pernicious (megaloblastic) anemia, neurological disorders (neuropathy, cognitive impairment) and psychiatric symptoms. Deficiencies are common in strict vegans, older people, and those with atrophic gastritis, Crohn's disease or previous gastric surgery. Early diagnosis is important because some neurological damage may be irreversible.",
  Glycémie:
    "Blood glucose measures the concentration of glucose in the blood, the body's main source of energy. Its regulation, mainly by insulin and glucagon, is essential to cell function. High fasting glucose may indicate diabetes, prediabetes, physiological stress or certain endocrine disorders. Low glucose may be due to excess insulin, certain drugs, liver or endocrine disorders, or prolonged fasting. Glucose fluctuations can affect many body systems and require regular monitoring in people at risk.",
  "Hémoglobine Glyquée":
    "Glycated hemoglobin (HbA1c) reflects average blood glucose over the last 2-3 months. It measures the percentage of hemoglobin irreversibly bound to glucose, which rises with blood glucose. Unlike a single glucose measurement, HbA1c is not affected by daily variations and does not require fasting. It is an essential tool for diagnosing diabetes (≥6.5%) and monitoring treatment. It helps assess the risk of microvascular and macrovascular complications of diabetes. Lowering HbA1c is associated with a significant reduction in these complications.",
  "Cholestérol HDL":
    'HDL (high-density lipoprotein) cholesterol is often called "good cholesterol" because it takes part in reverse cholesterol transport, from peripheral tissues to the liver, where it is eliminated. It has anti-inflammatory and antioxidant properties and contributes to cardiovascular protection. A low HDL level (<0.4 g/L) is an independent cardiovascular risk factor and may be associated with obesity, a sedentary lifestyle, smoking or genetic factors. A high level is generally beneficial, although some elevations are pathological.',
  "Cholestérol LDL":
    'LDL (low-density lipoprotein) cholesterol, often called "bad cholesterol", carries cholesterol from the liver to peripheral tissues. In excess, it builds up in artery walls, forming atherosclerotic plaques that can block vessels and cause cardiovascular disease. A high level is influenced by genetic factors, diet, a sedentary lifestyle or certain conditions. The treatment target depends on the patient\'s overall cardiovascular risk, with lower targets for people at high risk or in secondary prevention.',
  Triglycérides:
    "Triglycerides are the body's main energy storage fats. Carried in the blood by lipoproteins, they come from food or are made by the liver. High triglycerides may be linked to a diet rich in refined sugars or alcohol, obesity, diabetes, certain drugs or genetic factors. Very high levels (>10 g/L) raise the risk of acute pancreatitis, while moderate elevations are associated with increased cardiovascular risk, particularly alongside other risk factors such as low HDL.",
  "Transaminases TGO":
    "AST (aspartate aminotransferase, also called SGOT) is an enzyme found mainly in liver, heart and muscle cells. A raised blood level indicates damage to or destruction of cells in these tissues. An increase may be caused by viral or drug-induced hepatitis, fatty liver disease, excessive alcohol consumption, myocardial infarction, myopathy or intense muscular effort. The AST/ALT ratio can help identify the cause of liver damage.",
  "Transaminases TGP":
    "ALT (alanine aminotransferase, also called SGPT) is an enzyme found mostly in the liver, which makes it a more specific marker of liver damage than AST. A raised blood level signals liver cell breakdown, which can have various causes: viral, toxic or drug-induced hepatitis, metabolic fatty liver disease (NASH), alcoholic liver disease, autoimmune hepatitis or biliary obstruction. A persistent moderate elevation is common in non-alcoholic fatty liver disease, which is very widespread in Western countries.",
  "Gamma GT":
    "Gamma GT (gamma-glutamyl transferase) is an enzyme found in many tissues, mainly the bile ducts, liver, pancreas and kidneys. It takes part in glutathione metabolism and amino acid transport. A raised level is a sensitive but not very specific marker of hepatobiliary disease: cholestasis, excessive alcohol consumption, enzyme-inducing drugs, fatty liver disease, cholecystitis. A combined rise in gamma GT and alkaline phosphatase points to a bile duct condition.",
  "Score de fibrose hépatique":
    "The liver fibrosis score is calculated from blood biomarkers to assess the degree of fibrosis (scarring) of the liver without a biopsy. Whatever its cause (viral hepatitis, NASH, alcohol), this progressive fibrosis can develop into cirrhosis and compromise essential liver functions. Non-invasive scores (FIB-4, NAFLD Fibrosis Score, FibroTest) combine parameters such as age, platelets, transaminases or other biomarkers to estimate the likelihood of advanced fibrosis. A high score may require further tests (elastography, biopsy) and specific care.",
  TSH: "Thyroid-stimulating hormone (TSH) is produced by the pituitary gland and regulates the production of thyroid hormones (T3 and T4). It is the first-line test for assessing thyroid function. High TSH with low T4 indicates primary hypothyroidism (underactive thyroid); low TSH with high T4 indicates hyperthyroidism. Thyroid disorders may be autoimmune (Hashimoto's disease, Graves' disease), drug-induced, postpartum or linked to structural abnormalities. Treatment and follow-up are adapted to the cause and to the patient's clinical context.",
};
