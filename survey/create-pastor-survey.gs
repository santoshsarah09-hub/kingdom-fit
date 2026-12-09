function createKingdomFitPastorSurvey() {
  var form = FormApp.create('Kingdom Fit: Pastor Input & Ministry Needs Survey | पास्टर सुझाव सर्वेक्षण');
  form.setDescription(
    'Dear Pastor / Ministry Leader,\n' +
    'We are developing Kingdom Fit—a free, multilingual web tool on Eternal Word Ministry (eternalwordministry.com) designed to help church members discover how God wired them, uncover leadership blind spots, and find where they can faithfully serve in their local church. Before we finalize the tool, we value your pastoral wisdom and real-world experience. (Takes ~3 minutes)\n\n' +
    'आदरणीय पास्टर तथा अगुवाज्यू,\n' +
    'हामी स्थानीय मण्डलीका सदस्यहरूलाई परमेश्वरले कसरी बनाउनुभएको छ भनी चिन्न, नेतृत्वमा विकास गर्न, र मण्डलीको सही सेवामा जोडिन मद्दत गर्ने निःशुल्क वेब उपकरण Kingdom Fit निर्माण गर्दैछौं। यसलाई अन्तिम रूप दिनुअघि तपाईंको अमूल्य सल्लाह र अनुभव जान्न चाहन्छौं। (करिब ३ मिनेट लाग्नेछ)'
  );
  form.setCollectEmail(true);

  // Q1
  form.addMultipleChoiceItem()
    .setTitle('1. Preferred Language / मनपर्ने भाषा / पसंदीदा भाषा')
    .setChoiceValues(['English', 'नेपाली (Nepali)', 'हिन्दी (Hindi)', 'Other / अन्य'])
    .setRequired(true);

  // Q2
  form.addTextItem()
    .setTitle('2. Your Name & Ministry Role / तपाईंको नाम र जिम्मेवारी (e.g., Senior Pastor, Youth Pastor, Elder)')
    .setRequired(true);

  // Q3
  form.addTextItem()
    .setTitle('3. Church Name & City/Country / मण्डलीको नाम र स्थान (शहर/देश)')
    .setRequired(false);

  // Q4
  form.addScaleItem()
    .setTitle('4. In your congregation, how often do people serve in roles that do not match their natural wiring or spiritual gifts? / तपाईंको मण्डलीमा सदस्यहरू आफ्नो स्वभाव र वरदानसँग नमिल्ने सेवामा खटिने अवस्था कत्तिको आउँछ?')
    .setBounds(1, 5)
    .setLabels('1 = Rarely / विरलै', '5 = Very Frequently / धेरैजसो')
    .setRequired(true);

  // Q5
  form.addCheckboxItem()
    .setTitle('5. Biggest challenges when placing or developing volunteers in your church? / मण्डलीमा स्वयंसेवकहरूलाई सही स्थानमा राख्न र अगुवा विकास गर्न मुख्य चुनौतीहरू के-के हुन्?')
    .setChoiceValues([
      'People do not know their own strengths or spiritual gifts / मानिसहरूलाई आफ्नै वरदान थाहा छैन',
      'Too few willing workers (same few people do everything) / काम गर्ने मानिस थोरै छन्',
      'Lack of resources in Nepali, Hindi, or our heart language / आफ्नै भाषामा सामग्रीको अभाव छ',
      'People prefer visible stage roles over behind-the-scenes service / मञ्चको भूमिकामा बढी चाहना छ',
      'Volunteers burn out due to lack of leadership mentoring / अगुवाइ तालिमको अभावले स्वयंसेवकहरू थाक्छन्'
    ])
    .showOtherOption(true)
    .setRequired(true);

  // Q6
  form.addMultipleChoiceItem()
    .setTitle('6. If a free 4-minute online tool helped your members discover their ministry lane, blind spots, and 30-day growth plan—and sent you a summary—would you use it? / यदि ४ मिनेटको निःशुल्क उपकरणले सदस्यहरूलाई आफ्नो सेवकाइ क्षेत्र र ३०-दिने विकास योजना पत्ता लगाउन मद्दत गर्छ भने, के तपाईं प्रयोग गर्नुहुन्छ?')
    .setChoiceValues([
      'Yes, definitely / पक्कै प्रयोग गर्छु',
      'Probably yes, I would like to test it first / सम्भवतः गर्छु, पहिले हेर्न चाहन्छु',
      'Not sure yet / अझै निश्चित छैन',
      'No / गर्दिनँ'
    ])
    .setRequired(true);

  // Q7
  form.addCheckboxItem()
    .setTitle('7. Which languages would your congregation need most? / तपाईंको मण्डलीका लागि कुन भाषाहरू सबैभन्दा आवश्यक छन्?')
    .setChoiceValues([
      'English',
      'नेपाली (Nepali)',
      'हिन्दी (Hindi)',
      'भुटानी / जोङ्खा (Dzongkha)',
      'बर्मिज (Burmese)',
      'स्पेनिस (Spanish)'
    ])
    .showOtherOption(true)
    .setRequired(true);

  // Q8
  form.addMultipleChoiceItem()
    .setTitle('8. How would you prefer to receive a member\'s Kingdom Fit summary card? / सदस्यको Kingdom Fit सारांश कार्ड तपाईं कसरी प्राप्त गर्न चाहनुहुन्छ?')
    .setChoiceValues([
      'WhatsApp or Viber message from the member / WhatsApp वा Viber मार्फत',
      'Email summary / इमेलमार्फत',
      'Printed or PDF card brought to a pastoral meeting / भेटमा प्रिन्ट वा PDF कार्डमार्फत',
      'Any of the above / माथिका जुनसुकै माध्यमबाट'
    ])
    .setRequired(true);

  // Q9
  form.addMultipleChoiceItem()
    .setTitle('9. Would you be interested in a half-day "Right People, Right Places" Ministry Alignment Workshop for your leaders (English, Nepali, or Hindi)? / के तपाईं आफ्नो मण्डलीका अगुवाहरूका लागि आधा-दिने नेतृत्व कार्यशालामा इच्छुक हुनुहुन्छ?')
    .setChoiceValues([
      'Yes, please share details / हो, कृपया जानकारी पठाउनुहोस्',
      'Maybe in the future / भविष्यमा हुन सक्छ',
      'Just interested in the online tool for now / अहिलेको लागि अनलाइन उपकरणमा मात्र इच्छुक छु'
    ])
    .setRequired(false);

  // Q10
  form.addParagraphTextItem()
    .setTitle('10. What specific feature, question, or pastoral concern should we include so this tool truly blesses pastors like you? / यस उपकरणमा कुन विशेष कुरा वा प्रश्न समावेश गर्नुपर्छ? कृपया सुझाव दिनुहोस्।')
    .setRequired(false);

  Logger.log('Published Form URL (Share with Pastors): ' + form.getPublishedUrl());
  Logger.log('Edit Form URL (For You): ' + form.getEditUrl());
}
