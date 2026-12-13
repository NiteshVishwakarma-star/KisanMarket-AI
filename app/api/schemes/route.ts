import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, rateLimitExceededResponse } from '@/lib/security/rateLimit';
import { sanitizeText } from '@/lib/security/sanitize';
import { normalizeLanguage } from '@/lib/security/schemas';

export interface VerifiedScheme {
  id: string;
  category: 'income-support' | 'insurance' | 'credit' | 'soil' | 'irrigation' | 'market';
  schemeName: Record<'en' | 'hi' | 'mr' | 'gu' | 'ml', string>;
  description: Record<'en' | 'hi' | 'mr' | 'gu' | 'ml', string>;
  eligibilityCriteria: Record<'en' | 'hi' | 'mr' | 'gu' | 'ml', string[]>;
  requiredDocuments: Record<'en' | 'hi' | 'mr' | 'gu' | 'ml', string[]>;
  applicationProcedure: Record<'en' | 'hi' | 'mr' | 'gu' | 'ml', string[]>;
  officialWebsite: string;
  helplineNumber: string;
  ministry: string;
  lastVerifiedDate: string;
  incomeEligibility: 'all' | 'low' | 'medium';
  landSizeEligibility: 'all' | 'small' | 'marginal';
}

export const VERIFIED_SCHEMES: VerifiedScheme[] = [
  {
    id: 'pm-kisan',
    category: 'income-support',
    schemeName: {
      en: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
      hi: 'पीएम-किसान (प्रधानमंत्री किसान सम्मान निधि)',
      mr: 'पीएम-किसान (प्रधानमंत्री किसान सन्मान निधी)',
      gu: 'પીએમ-કિસાન (પ્રધાનમંત્રી કિસાન સમ્માન નિધિ)',
      ml: 'പിഎം-കിസാൻ (പ്രധാനമന്ത്രി കിസാൻ സമ്മാൻ നിധി)',
    },
    description: {
      en: 'Direct income support of ₹6,000 per year transferred in three equal installments of ₹2,000 directly into Aadhaar-seeded bank accounts.',
      hi: 'पात्र किसान परिवारों को ₹6,000 प्रति वर्ष (₹2,000 की तीन समान किस्तों में) सीधे बैंक खाते (DBT) में सहायता।',
      mr: 'पात्र शेतकरी कुटुंबांना वर्षाला ₹६,००० (₹२,००० च्या तीन समान हप्त्यांमध्ये) थेट आधार-लिंक्ड बँक खात्यात आर्थिक मदत.',
      gu: 'પાત્ર ખેડૂત પરિવારોને વાર્ષિક ₹6,000 ત્રણ સમાન હપ્તામાં સીધા બેંક ખાતામાં સહાય.',
      ml: 'അർഹരായ കർഷക കുടുംബങ്ങൾക്ക് പ്രതിവർഷം ₹6,000 മൂന്ന് ഗഡുക്കളായി നേരിട്ട് ബാങ്ക് അക്കൗണ്ടിലേക്ക് നൽകുന്നു.',
    },
    eligibilityCriteria: {
      en: [
        'Landholding farmer families having cultivable land in their name (as per state land records)',
        'Aadhaar-seeded bank account & mandatory e-KYC completed',
        'Excludes institutional landholders, constitutional post holders, and income tax payers',
      ],
      hi: [
        'राज्य भूमि अभिलेखों के अनुसार खेती योग्य भूमि वाले किसान परिवार',
        'आधार-लिंक्ड बैंक खाता और अनिवार्य e-KYC पूर्ण होना आवश्यक',
        'आयकर दाता और संस्थागत भूमिधारक पात्र नहीं हैं',
      ],
      mr: [
        'राज्याच्या जमीन नोंदीनुसार लागवडयोग्य जमीन असलेली शेतकरी कुटुंबे',
        'आधार-लिंक्ड बँक खाते आणि अनिवार्य e-KYC पूर्ण असणे आवश्यक',
        'संस्थात्मक जमीनधारक व आयकरदाते या योजनेस पात्र नाहीत',
      ],
      gu: [
        'રાજ્યના જમીન રેકોર્ડ મુજબ ખેતીલાયક જમીન ધરાવતા ખેડૂત પરિવારો',
        'આધાર-લિંક્ડ બેંક ખાતું અને e-KYC ફરજિયાત',
        'આવકવેરા દાતાઓ અને સંસ્થાકીય જમીનધારકો પાત્ર નથી',
      ],
      ml: [
        'സംസ്ഥാന ഭൂരേഖകൾ പ്രകാരം കൃഷിയോഗ്യമായ ഭൂമിയുള്ള കർഷക കുടുംബങ്ങൾ',
        'ആധാർ ബന്ധിപ്പിച്ച ബാങ്ക് അക്കൗണ്ടും നിർബന്ധിത e-KYC-യും പൂർത്തിയാക്കിയിരിക്കണം',
        'ആദായനികുതി ദായകരും സ്ഥാപന ഭൂവുടമകളും അർഹരല്ല',
      ],
    },
    requiredDocuments: {
      en: ['Aadhaar Card', 'Land Record (7/12 / Khatauni / RoR)', 'Aadhaar-seeded Bank Passbook', 'Registered Mobile Number'],
      hi: ['आधार कार्ड', 'भूमि अभिलेख (खतौनी / 7/12)', 'आधार-लिंक्ड बैंक खाता', 'मोबाइल नंबर'],
      mr: ['आधार कार्ड', 'जमिनीचा ७/१२ उतारा किंवा खाते उतारा', 'आधार-लिंक्ड बँक पासबुक', 'मोबाईल क्रमांक'],
      gu: ['આધાર કાર્ડ', 'જમીનનો ઉતારો (7/12, 8-A)', 'આધાર-લિંક્ડ બેંક પાસબુક', 'મોબાઇલ નંબર'],
      ml: ['ആധാർ കാർഡ്', 'ഭൂരേഖ / കരം അടച്ച രസീത്', 'ആധാർ ലിങ്ക് ചെയ്ത ബാങ്ക് അക്കൗണ്ട്', 'മൊബൈൽ നമ്പർ'],
    },
    applicationProcedure: {
      en: [
        'Visit official portal pmkisan.gov.in or your nearest Common Service Centre (CSC)',
        'Select "New Farmer Registration", verify Aadhaar and mobile OTP',
        'Submit land details and bank particulars, then complete e-KYC',
      ],
      hi: [
        'आधिकारिक पोर्टल pmkisan.gov.in या नजदीकी CSC केंद्र पर जाएं',
        '"New Farmer Registration" चुनकर आधार व OTP सत्यापित करें',
        'भूमि व बैंक विवरण जमा करें और e-KYC पूरा करें',
      ],
      mr: [
        'अधिकृत पोर्टल pmkisan.gov.in किंवा जवळच्या CSC केंद्रावर जा',
        '"New Farmer Registration" निवडून आधार आणि OTP पडताळा',
        'जमीन व बँक तपशील अपलोड करून e-KYC पूर्ण करा',
      ],
      gu: [
        'સત્તાવાર પોર્ટલ pmkisan.gov.in અથવા નજીકના CSC કેન્દ્રની મુલાકાત લો',
        '"New Farmer Registration" દ્વારા આધાર અને OTP ચકાસો',
        'જમીન અને બેંક વિગતો સબમિટ કરી e-KYC પૂર્ણ કરો',
      ],
      ml: [
        'pmkisan.gov.in എന്ന ഔദ്യോഗിക പോർട്ടലോ അടുത്തുള്ള അക്ഷയ/CSC കേന്ദ്രമോ സന്ദർശിക്കുക',
        '"New Farmer Registration" തിരഞ്ഞെടുത്ത് ആധാർ OTP പരിശോധിക്കുക',
        'ഭൂവിവരങ്ങളും ബാങ്ക് വിശദാംശങ്ങളും നൽകി e-KYC പൂർത്തിയാക്കുക',
      ],
    },
    officialWebsite: 'https://pmkisan.gov.in/',
    helplineNumber: '155261 / 011-24300606',
    ministry: 'Ministry of Agriculture & Farmers Welfare, Govt. of India',
    lastVerifiedDate: '2025-11-01',
    incomeEligibility: 'all',
    landSizeEligibility: 'all',
  },
  {
    id: 'pmfby',
    category: 'insurance',
    schemeName: {
      en: 'PMFBY (Pradhan Mantri Fasal Bima Yojana)',
      hi: 'प्रधानमंत्री फसल बीमा योजना (PMFBY)',
      mr: 'प्रधानमंत्री पीक विमा योजना (PMFBY)',
      gu: 'પ્રધાનમંત્રી ફસલ બીમા યોજના (PMFBY)',
      ml: 'പ്രധാനമന്ത്രി ഫസൽ ബീമാ യോജന (PMFBY)',
    },
    description: {
      en: 'Comprehensive crop insurance against natural calamities, pests, and post-harvest losses with capped farmer premiums (2% Kharif, 1.5% Rabi, 5% commercial crops).',
      hi: 'प्राकृतिक आपदाओं, कीटों और फसल नुकसान से सुरक्षा; किसान प्रीमियम केवल 2% खरीफ, 1.5% रबी और 5% नकदी फसलों पर सीमित।',
      mr: 'नैसर्गिक आपत्ती व कीड-रोगांपासून पीक विमा संरक्षण; शेतकरी हप्ता खरीप २%, रबी १.५% आणि नगदी पिकांसाठी ५% इतकाच.',
      gu: 'કુદરતી આફતો અને જીવાત સામે પાક વીમો (ખરીફ 2%, રવિ 1.5%, બાગાયતી/વાણિજ્યિક 5% પ્રીમિયમ).',
      ml: 'പ്രകൃതിക്ഷോഭങ്ങളിലും വിളനാശത്തിലും കർഷകർക്ക് കുറഞ്ഞ പ്രീമിയത്തിൽ (ഖരീഫ് 2%, റബി 1.5%) വിള ഇൻഷുറൻസ് സംരക്ഷണം.',
    },
    eligibilityCriteria: {
      en: [
        'All farmers including sharecroppers and tenant farmers growing notified crops in notified areas',
        'Enrollment before seasonal cut-off dates (voluntary for loanee & non-loanee farmers)',
      ],
      hi: [
        'अधिसूचित क्षेत्रों में अधिसूचित फसलें उगाने वाले सभी किसान (बटाईदार व किरायेदार सहित)',
        'ऋतुवार अंतिम तिथि से पहले आवेदन (ऋणी व गैर-ऋणी किसानों के लिए स्वैच्छिक)',
      ],
      mr: [
        'अधिसूचित क्षेत्रातील अधिसूचित पिके घेणारे सर्व शेतकरी (भाडेकरू/वाटेकरी शेतकऱ्यांसह)',
        'हंगामी अंतिम मुदतीपूर्वी अर्ज करणे आवश्यक',
      ],
      gu: [
        'સૂચિત વિસ્તારોમાં સૂચિત પાક ઉગાડતા તમામ ખેડૂતો (ભાગીદારો સહિત)',
        'મોસમી અંતિમ તારીખ પહેલાં નોંધણી ફરજિયાત',
      ],
      ml: [
        'വിജ്ഞാപനം ചെയ്ത പ്രദേശങ്ങളിലെ എല്ലാ കർഷകരും (പാട്ടക്കർഷകർ ഉൾപ്പെടെ)',
        'സീസൺ അവസാന തീയതിക്ക് മുമ്പായി അപേക്ഷിക്കണം',
      ],
    },
    requiredDocuments: {
      en: ['Aadhaar Card', 'Land Possession / Tenancy Certificate', 'Sowing Declaration Certificate', 'Bank Passbook'],
      hi: ['आधार कार्ड', 'भूमि स्वामित्व / बटाईदार प्रमाणपत्र', 'बुवाई प्रमाणपत्र', 'बैंक पासबुक'],
      mr: ['आधार कार्ड', '७/१२ उतारा किंवा भाडेपट्टा करार', 'पीक पेरा प्रमाणपत्र', 'बँक पासबुक'],
      gu: ['આધાર કાર્ડ', 'જમીનનો દસ્તાવેજ / ભાડા કરાર', 'વાવણી प्रमाणपत्र', 'બેંક પાસબુક'],
      ml: ['ആധാർ കാർഡ്', 'ഭൂമി രേഖ / പാട്ടക്കരാർ', 'വിള സർട്ടിഫിക്കറ്റ്', 'ബാങ്ക് പാസ്ബുക്ക്'],
    },
    applicationProcedure: {
      en: [
        'Apply via pmfby.gov.in, bank branch, CSC centre, or Krishi Rakshak App',
        'Report crop loss within 72 hours via Krishi Rakshak helpline 14447 or portal',
      ],
      hi: [
        'pmfby.gov.in, बैंक शाखा, CSC या क्रॉप इंश्योरेंस ऐप से आवेदन करें',
        'फसल नुकसान की सूचना 72 घंटे के भीतर हेल्पलाइन 14447 पर दर्ज करें',
      ],
      mr: [
        'pmfby.gov.in, बँक शाखा किंवा CSC केंद्राद्वारे अर्ज करा',
        'पिकाचे नुकसान झाल्यास ७२ तासांत १४४४७ हेल्पलाइनवर कळवा',
      ],
      gu: [
        'pmfby.gov.in, બેંક શાખા અથવા CSC મારફતે અરજી કરો',
        'પાક નુકસાનની જાણ 72 કલાકમાં 14447 પર કરો',
      ],
      ml: [
        'pmfby.gov.in, ബാങ്ക് ശാഖ, അല്ലെങ്കിൽ CSC വഴി അപേക്ഷിക്കുക',
        'വിളനാശം ഉണ്ടായാൽ 72 മണിക്കൂറിനുള്ളിൽ 14447 എന്ന നമ്പറിൽ അറിയിക്കുക',
      ],
    },
    officialWebsite: 'https://pmfby.gov.in/',
    helplineNumber: '14447',
    ministry: 'Ministry of Agriculture & Farmers Welfare, Govt. of India',
    lastVerifiedDate: '2025-11-01',
    incomeEligibility: 'all',
    landSizeEligibility: 'all',
  },
  {
    id: 'kcc',
    category: 'credit',
    schemeName: {
      en: 'Kisan Credit Card (KCC) with Interest Subvention',
      hi: 'किसान क्रेडिट कार्ड (KCC) ब्याज अनुदान सहित',
      mr: 'किसान क्रेडिट कार्ड (KCC) व्याज सवलतीसह',
      gu: 'કિસાન ક્રેડિટ કાર્ડ (KCC)',
      ml: 'കിസാൻ ക്രെഡിറ്റ് കാർഡ് (KCC)',
    },
    description: {
      en: 'Short-term crop and allied credit at subsidized rates (effective 4% p.a. up to ₹3 lakh with timely repayment incentive under Modified Interest Subvention Scheme).',
      hi: 'फसल व पशुपालन हेतु सस्ती ऋण सुविधा; समय पर चुकौती पर ₹3 लाख तक प्रभावी 4% वार्षिक ब्याज दर।',
      mr: 'पीक व शेतीपूरक व्यवसायासाठी सवलतीचे कर्ज; वेळेवर परतफेड केल्यास ₹३ लाखापर्यंत प्रभावी ४% व्याजदर.',
      gu: 'પાક અને પશુપાલન માટે સસ્તું ધિરાણ (સમયસર ચુકવણી પર ₹3 લાખ સુધી 4% અસરકારક વ્યાજ).',
      ml: 'കൃഷിക്കും അനുബന്ധ മേഖലകൾക്കും കുറഞ്ഞ പലിശയ്ക്ക് വായ്പ; കൃത്യസമയത്ത് തിരിച്ചടച്ചാൽ ₹3 ലക്ഷം വരെ 4% ഫലപ്രദമായ പലിശ നിരക്ക്.',
    },
    eligibilityCriteria: {
      en: [
        'Owner cultivators, tenant farmers, oral lessees, and SHGs/JLGs of farmers',
        'Also covers Animal Husbandry and Fisheries farmers',
      ],
      hi: [
        'भूमि स्वामी किसान, बटाईदार, पट्टेदार और किसान स्वयं सहायता समूह',
        'पशुपालन व मत्स्य पालन किसान भी पात्र',
      ],
      mr: [
        'जमीनधारक शेतकरी, कुळ, बटईदार आणि बचत गट',
        'पशुपालन व मत्स्यपालन करणारे शेतकरीही पात्र',
      ],
      gu: [
        'જમીન માલિક ખેડૂતો, ભાગીદારો અને ખેડૂત જૂથો',
        'પશુપાલન અને મત્સ્યપાલન ખેડૂતો પણ પાત્ર',
      ],
      ml: [
        'ഭൂവുടമ കർഷകർ, പാട്ടക്കർഷകർ, കർഷക സംഘങ്ങൾ',
        'മൃഗസംരക്ഷണം, മത്സ്യബന്ധന കർഷകരും അർഹരാണ്',
      ],
    },
    requiredDocuments: {
      en: ['KCC Application Form', 'Aadhaar & PAN/Voter ID', 'Land Records', 'Passport Photographs'],
      hi: ['KCC आवेदन पत्र', 'आधार और पहचान पत्र', 'भूमि अभिलेख', 'पासपोर्ट फोटो'],
      mr: ['KCC अर्ज फॉर्म', 'आधार व ओळखपत्र', 'जमीन उतारा', 'पासपोर्ट साईज फोटो'],
      gu: ['KCC અરજી ફોર્મ', 'આધાર અને ઓળખપત્ર', 'જમીન રેકોર્ડ', 'પાસપોર્ટ ફોટા'],
      ml: ['KCC അപേക്ഷാ ഫോം', 'ആധാറും തിരിച്ചറിയൽ രേഖയും', 'ഭൂരേഖകൾ', 'പാസ്പോർട്ട് സൈസ് ഫോട്ടോ'],
    },
    applicationProcedure: {
      en: [
        'Apply at your nearest public/cooperative/regional rural bank branch or via CSC / JanSamarth portal',
        'Submit KYC and landholding verification for credit limit sanction',
      ],
      hi: [
        'नजदीकी बैंक शाखा, सहकारी बैंक, CSC या जनसमर्थ पोर्टल पर आवेदन करें',
        'KYC व भूमि सत्यापन के बाद क्रेडिट सीमा स्वीकृत होती है',
      ],
      mr: [
        'जवळच्या बँक शाखा, सहकारी बँक, CSC किंवा जनसमर्थ पोर्टलवर अर्ज करा',
        'KYC आणि जमीन पडताळणीनंतर कर्ज मर्यादा मंजूर होते',
      ],
      gu: [
        'નજીકની બેંક શાખા, CSC અથવા જનસમર્થ પોર્ટલ પર અરજી કરો',
        'KYC અને જમીન ચકાસણી બાદ ક્રેડિટ મર્યાદા મંજૂર થાય છે',
      ],
      ml: [
        'അടുത്തുള്ള ബാങ്ക് ശാഖ, സഹകരണ ബാങ്ക്, CSC അല്ലെങ്കിൽ JanSamarth പോർട്ടൽ വഴി അപേക്ഷിക്കുക',
        'KYC, ഭൂമി പരിശോധനകൾക്ക് ശേഷം വായ്പാ പരിധി അനുവദിക്കും',
      ],
    },
    officialWebsite: 'https://www.jansamarth.in/',
    helplineNumber: '1800-180-1551',
    ministry: 'Ministry of Agriculture & Ministry of Finance, Govt. of India',
    lastVerifiedDate: '2025-11-01',
    incomeEligibility: 'all',
    landSizeEligibility: 'all',
  },
  {
    id: 'soil-health-card',
    category: 'soil',
    schemeName: {
      en: 'Soil Health Card (SHC) Scheme',
      hi: 'मृदा स्वास्थ्य कार्ड योजना',
      mr: 'मृदा आरोग्य कार्ड योजना (Soil Health Card)',
      gu: 'સોઇલ હેલ્થ કાર્ડ યોજના',
      ml: 'സോയിൽ ഹെൽത്ത് കാർഡ് പദ്ധതി',
    },
    description: {
      en: 'Provides soil nutrient status report (N, P, K, pH, EC, micronutrients) and crop-wise fertilizer guidance to optimize input costs.',
      hi: 'खेत की मिट्टी की जांच (NPK, pH व सूक्ष्म पोषक तत्व) और फसल-अनुसार संतुलित खाद की सिफारिश।',
      mr: 'शेतातील मातीचे परीक्षण (NPK, pH व सूक्ष्म अन्नद्रव्ये) करून पीकनिहाय संतुलित खत मात्रेचे मार्गदर्शन.',
      gu: 'જમીનના પોષક તત્વોની તપાસ અને પાક મુજબ ખાતર ભલામણ.',
      ml: 'മണ്ണിലെ പോഷക ഘടകങ്ങളുടെ പരിശോധനയും വിളകൾക്കനുസരിച്ചുള്ള വളപ്രയോഗ ശുപാർശകളും നൽകുന്നു.',
    },
    eligibilityCriteria: {
      en: ['Available to all agricultural farmers across India with no land size restriction'],
      hi: ['भारत के सभी किसानों के लिए उपलब्ध, भूमि आकार की कोई सीमा नहीं'],
      mr: ['सर्व शेतकऱ्यांसाठी उपलब्ध, जमिनीच्या आकाराची कोणतीही अट नाही'],
      gu: ['ભારતના તમામ ખેડૂતો માટે ઉપલબ્ધ, જમીનની કોઈ મર્યાદા નથી'],
      ml: ['ഭൂമിയുടെ അളവ് പരിധിയില്ലാതെ എല്ലാ കർഷകർക്കും ലഭ്യമാണ്'],
    },
    requiredDocuments: {
      en: ['Aadhaar Card / Farmer ID', 'Basic Land Location / Survey Number', 'Mobile Number'],
      hi: ['आधार कार्ड / किसान आईडी', 'भूमि सर्वे नंबर / खसरा', 'मोबाइल नंबर'],
      mr: ['आधार कार्ड / शेतकरी ओळखपत्र', 'गट / सर्वे क्रमांक', 'मोबाईल क्रमांक'],
      gu: ['આધાર કાર્ડ', 'સર્વે નંબર', 'મોબાઇલ નંબર'],
      ml: ['ആധാർ കാർഡ്', 'സർവേ നമ്പർ', 'മൊബൈൽ നമ്പർ'],
    },
    applicationProcedure: {
      en: [
        'Contact local Village Agriculture Assistant or KVK for soil sample collection',
        'Download digital card from soilhealth.dac.gov.in using mobile number or sample ID',
      ],
      hi: [
        'मिट्टी के नमूने के लिए ग्राम कृषि सहायक या KVK से संपर्क करें',
        'soilhealth.dac.gov.in से अपना डिजिटल कार्ड डाउनलोड करें',
      ],
      mr: [
        'माती नमुना तपासणीसाठी गावातील कृषी सहाय्यक किंवा KVK शी संपर्क साधा',
        'soilhealth.dac.gov.in वरून डिजिटल मृदा आरोग्य कार्ड डाउनलोड करा',
      ],
      gu: [
        'માટીના નમૂના માટે ગ્રામ્ય કૃષિ સહાયક કે KVK નો સંપર્ક કરો',
        'soilhealth.dac.gov.in પરથી કાર્ડ ડાઉનલોડ કરો',
      ],
      ml: [
        'മണ്ണ് സാമ്പിൾ ശേഖരണത്തിനായി കൃഷിഭവൻ അല്ലെങ്കിൽ KVK-യുമായി ബന്ധപ്പെടുക',
        'soilhealth.dac.gov.in വഴി ഡിജിറ്റൽ കാർഡ് ഡൗൺലോഡ് ചെയ്യുക',
      ],
    },
    officialWebsite: 'https://soilhealth.dac.gov.in/',
    helplineNumber: '1800-180-1551',
    ministry: 'Ministry of Agriculture & Farmers Welfare, Govt. of India',
    lastVerifiedDate: '2025-11-01',
    incomeEligibility: 'all',
    landSizeEligibility: 'all',
  },
  {
    id: 'pm-kusum',
    category: 'irrigation',
    schemeName: {
      en: 'PM-KUSUM (Solar Pump & Renewable Energy for Farmers)',
      hi: 'पीएम-कुसुम योजना (सोलर पंप सब्सिडी)',
      mr: 'पीएम-कुसुम योजना (सौर कृषी पंप अनुदान)',
      gu: 'પીએમ-કુસુમ (સોલર પંપ સબસિડી)',
      ml: 'പിഎം-കുസും (സോളാർ പമ്പ് സബ്സിഡി)',
    },
    description: {
      en: 'Supports installation of standalone off-grid solar agriculture water pumps and solarization of existing grid-connected pumps to reduce diesel/electricity dependency.',
      hi: 'ऑफ-ग्रिड सोलर कृषि पंप लगाने और मौजूदा पंपों के सौरीकरण पर केंद्र व राज्य सरकार द्वारा सब्सिडी।',
      mr: 'शेतकऱ्यांसाठी सौर कृषी पंप बसवण्यासाठी व विजेवरील पंप सौर ऊर्जेवर आणण्यासाठी शासकीय अनुदान.',
      gu: 'સોલર સિંચાઈ પંપ લગાવવા માટે કેન્દ્ર અને રાજ્ય સરકારની સબસિડી સહાય.',
      ml: 'കർഷകർക്ക് സോളാർ ജലസേചന പമ്പുകൾ സ്ഥാപിക്കുന്നതിനുള്ള കേന്ദ്ര-സംസ്ഥാന സബ്സിഡി പദ്ധതി.',
    },
    eligibilityCriteria: {
      en: [
        'Individual farmers, Water User Associations, FPOs, and cooperatives with valid water source',
        'Subsidy share and pump HP norms follow respective State Nodal Agency guidelines',
      ],
      hi: [
        'जल स्रोत वाले किसान, FPO व किसान सहकारी समितियां',
        'सब्सिडी प्रतिशत व पंप क्षमता राज्य नोडल एजेंसी के दिशानिर्देशों के अनुसार',
      ],
      mr: [
        'शेतात पाण्याचा स्रोत असलेले शेतकरी, FPO आणि सहकारी संस्था',
        'अनुदान व पंप क्षमतेचे निकष संबंधित राज्य ऊर्जा एजन्सीनुसार लागू राहतात',
      ],
      gu: [
        'પાણીનો સ્ત્રોત ધરાવતા ખેડૂતો અને ખેડૂત જૂથો',
        'રાજ્ય નોડલ એજન્સીના નિયમો મુજબ સબસિડી',
      ],
      ml: [
        'ജലസ്രോതസ്സുള്ള കർഷകർ, FPO-കൾ, സഹകരണ സംഘങ്ങൾ',
        'സംസ്ഥാന നോഡൽ ഏജൻസി മാനദണ്ഡങ്ങൾ പ്രകാരം സബ്സിഡി',
      ],
    },
    requiredDocuments: {
      en: ['Aadhaar Card', 'Land Ownership Document', 'Bank Account Details', 'Passport Photo'],
      hi: ['आधार कार्ड', 'भूमि स्वामित्व दस्तावेज', 'बैंक खाता विवरण', 'पासपोर्ट फोटो'],
      mr: ['आधार कार्ड', '७/१२ जमीन उतारा', 'बँक पासबुक', 'पासपोर्ट फोटो'],
      gu: ['આધાર કાર્ડ', 'જમીન રેકોર્ડ', 'બેંક વિગતો', 'ફોટો'],
      ml: ['ആധാർ കാർഡ്', 'ഭൂരേഖ', 'ബാങ്ക് അക്കൗണ്ട് വിവരങ്ങൾ', 'ഫോട്ടോ'],
    },
    applicationProcedure: {
      en: [
        'Check your official State Nodal Agency portal listed on pmkusum.mnre.gov.in (beware of fake third-party sites)',
        'Submit farmer application with land & water-source declaration',
      ],
      hi: [
        'pmkusum.mnre.gov.in पर सूचीबद्ध अपने राज्य के आधिकारिक पोर्टल से आवेदन करें (नकली वेबसाइटों से सावधान रहें)',
        'भूमि और जल स्रोत घोषणा के साथ आवेदन जमा करें',
      ],
      mr: [
        'pmkusum.mnre.gov.in वर दिलेल्या राज्य शासनाच्या अधिकृत पोर्टलवरच अर्ज करा (बनावट वेबसाइट्सपासून सावध राहा)',
        'जमीन व पाण्याच्या स्रोताचा तपशील भरा',
      ],
      gu: [
        'pmkusum.mnre.gov.in પર આપેલ અધિકૃત રાજ્ય પોર્ટલ દ્વારા અરજી કરો',
        'જમીન અને પાણીના સ્ત્રોતની વિગત સબમિટ કરો',
      ],
      ml: [
        'pmkusum.mnre.gov.in-ൽ നൽകിയിട്ടുള്ള സംസ്ഥാന ഔദ്യോഗിക പോർട്ടൽ വഴി മാത്രം അപേക്ഷിക്കുക',
        'ഭൂമിയുടെയും ജലസ്രോതസ്സിന്റെയും വിവരങ്ങൾ സമർപ്പിക്കുക',
      ],
    },
    officialWebsite: 'https://pmkusum.mnre.gov.in/',
    helplineNumber: '1800-180-3333',
    ministry: 'Ministry of New & Renewable Energy (MNRE), Govt. of India',
    lastVerifiedDate: '2025-11-01',
    incomeEligibility: 'all',
    landSizeEligibility: 'small',
  },
  {
    id: 'enam',
    category: 'market',
    schemeName: {
      en: 'e-NAM (National Agriculture Market)',
      hi: 'ई-नाम (राष्ट्रीय कृषि बाजार)',
      mr: 'ई-नाम (राष्ट्रीय कृषी बाजार मंच)',
      gu: 'ઈ-નામ (રાષ્ટ્રીય કૃષિ બજાર)',
      ml: 'ഇ-നാം (ദേശീയ കാർഷിക വിപണി)',
    },
    description: {
      en: 'Pan-India electronic trading portal networking existing APMC mandis for transparent price discovery and online payment settlement to farmers.',
      hi: 'देश की APMC मंडियों को जोड़ने वाला ऑनलाइन पोर्टल, जिससे पारदर्शी बोली और सीधे खाते में भुगतान मिलता है।',
      mr: 'देशातील APMC बाजार समित्या जोडणारे ऑनलाइन पोर्टल — पारदर्शक लिलाव व शेतकऱ्यांच्या खात्यात थेट पेमेंट.',
      gu: 'APMC મંડીઓને જોડતું ઓનલાઈન પોર્ટલ જેનાથી પારદર્શક ભાવ અને સીધી ચુકવણી મળે છે.',
      ml: 'കാർഷിക ഉൽപ്പന്നങ്ങൾക്ക് സുതാര്യമായ ലേലവും നേരിട്ടുള്ള ഓൺലൈൻ പേയ്‌മെന്റും ഉറപ്പാക്കുന്ന ദേശീയ APMC പോർട്ടൽ.',
    },
    eligibilityCriteria: {
      en: ['Any farmer selling produce at an e-NAM integrated APMC mandi or via registered FPO'],
      hi: ['e-NAM से जुड़ी APMC मंडी या FPO के माध्यम से उपज बेचने वाले सभी किसान'],
      mr: ['e-NAM संलग्न APMC बाजार समितीत किंवा FPO मार्फत माल विकणारे सर्व शेतकरी'],
      gu: ['e-NAM સાથે જોડાયેલ APMC મંડીમાં વેચાણ કરતા તમામ ખેડૂતો'],
      ml: ['e-NAM ബന്ധിപ്പിച്ച APMC വിപണികളിൽ വിള വിൽക്കുന്ന എല്ലാ കർഷകരും'],
    },
    requiredDocuments: {
      en: ['Aadhaar / Voter ID', 'Bank Passbook & IFSC', 'Mobile Number'],
      hi: ['आधार / पहचान पत्र', 'बैंक पासबुक व IFSC', 'मोबाइल नंबर'],
      mr: ['आधार / ओळखपत्र', 'बँक पासबुक व IFSC', 'मोबाईल क्रमांक'],
      gu: ['આધાર કાર્ડ', 'બેંક પાસબુક અને IFSC', 'મોબાઇલ નંબર'],
      ml: ['ആധാർ കാർഡ്', 'ബാങ്ക് പാസ്ബുക്കും IFSC-യും', 'മൊബൈൽ നമ്പർ'],
    },
    applicationProcedure: {
      en: [
        'Register free online at enam.gov.in/web/ or at your local APMC e-NAM helpdesk',
        'Receive Farmer ID, upload lot at mandi gate, and receive e-auction bids & direct payout',
      ],
      hi: [
        'enam.gov.in/web/ या अपनी APMC मंडी के हेल्पडेस्क पर निःशुल्क पंजीकरण करें',
        'किसान ID प्राप्त करें और ऑनलाइन नीलामी के बाद सीधे बैंक में भुगतान पाएं',
      ],
      mr: [
        'enam.gov.in/web/ किंवा स्थानिक APMC मंडी हेल्पडेस्कवर मोफत नोंदणी करा',
        'शेतकरी ID मिळवून ई-लिलावाद्वारे थेट बँकेत रक्कम मिळवा',
      ],
      gu: [
        'enam.gov.in/web/ અથવા સ્થાનિક APMC હેલ્પડેસ્ક પર નોંધણી કરાવો',
        'ઈ-હરાજી દ્વારા પારદર્શક ભાવ અને સીધું પેમેન્ટ મેળવો',
      ],
      ml: [
        'enam.gov.in/web/ വഴിയോ അടുത്തുള്ള APMC ഹെൽപ്പ് ഡെസ്കിലോ സൗജന്യമായി രജിസ്റ്റർ ചെയ്യുക',
        'ഇ-ലേലത്തിലൂടെ മികച്ച വിലയും നേരിട്ട് ബാങ്ക് പേയ്‌മെന്റും നേടുക',
      ],
    },
    officialWebsite: 'https://enam.gov.in/web/',
    helplineNumber: '1800-270-0224',
    ministry: 'Ministry of Agriculture & Farmers Welfare (SFAC), Govt. of India',
    lastVerifiedDate: '2025-11-01',
    incomeEligibility: 'all',
    landSizeEligibility: 'all',
  },
];

export async function GET(request: NextRequest): Promise<NextResponse> {
  const rateLimit = checkRateLimit(request, {
    bucket: 'schemes',
    limit: 60,
    windowMs: 10 * 60 * 1000,
  });
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(rateLimit);
  }

  const { searchParams } = new URL(request.url);
  const lang = normalizeLanguage(searchParams.get('lang'));
  const category = sanitizeText(searchParams.get('category'), 30).toLowerCase();
  const q = sanitizeText(searchParams.get('q'), 80).toLowerCase();

  const filtered = VERIFIED_SCHEMES.filter((s) => {
    if (category && category !== 'all' && s.category !== category) return false;
    if (q) {
      const hay = `${s.schemeName[lang]} ${s.schemeName.en} ${s.description[lang]} ${s.description.en}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return NextResponse.json(
    {
      schemes: filtered,
      meta: {
        total: filtered.length,
        source: 'Official Central Government Portal Directory (gov.in)',
        lastVerifiedDate: '2025-11-01',
        disclaimer:
          'Verify state-specific add-ons, cut-off dates, and eligibility updates on the linked official .gov.in portal before applying.',
      },
    },
    { status: 200 }
  );
}
