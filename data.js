/* =========================================================
   Lexis IELTS — Nội dung học tập
   Toàn bộ đề luyện tập trong file này là nội dung gốc, viết theo
   định dạng IELTS. Thêm đề mới bằng cách thêm object cùng cấu trúc.
   ========================================================= */

const DATA = {
  /* ---------------- LISTENING ----------------
     transcript: [mã người nói, câu thoại] — được đọc bằng Web Speech API.
     groups[].type: gap | mc | match | map | summary
  */
  listening: [
    {
      id: 'l1-sports-centre',
      part: 1,
      level: 'basic',
      title: 'Riverside Sports Centre Membership',
      context: 'Một khách hàng gọi điện đăng ký thẻ hội viên tại trung tâm thể thao.',
      minutes: 8,
      speakers: { R: 'Receptionist', C: 'Caller' },
      transcript: [
        ['R', 'Good morning, Riverside Sports Centre. How can I help you?'],
        ['C', 'Hi. I would like to join the centre, and I was hoping to sign up over the phone.'],
        ['R', 'Of course. Can I take your full name first?'],
        ['C', 'Yes, it is Daniel Hartley. That is H, A, R, T, L, E, Y.'],
        ['R', 'Thank you, Mr Hartley. And what is your address?'],
        ['C', 'It is 42 Mill Road, in Westbridge.'],
        ['R', 'Lovely. And what do you do for a living?'],
        ['C', 'I am a nurse at the city hospital, so I often work late shifts.'],
        ['R', 'Then I would recommend our Flexi membership rather than Standard. Standard only covers weekdays until six p.m., while Flexi gives you access from six in the morning until eleven at night, every day.'],
        ['C', 'Flexi sounds right. How much is it?'],
        ['R', 'It is 38 pounds a month. Standard is 29.'],
        ['C', 'Fine. Which activities are included?'],
        ['R', 'The gym and the swimming pool are included, and the tennis courts can be booked at no charge. Yoga classes, however, cost extra.'],
        ['C', 'And when can I start?'],
        ['R', 'Your card will be ready on Thursday. Just bring a passport photo with you when you collect it.'],
        ['C', 'Perfect. Thank you very much.'],
      ],
      groups: [
        {
          type: 'gap',
          instruction: 'Complete the form below. Write ONE WORD AND/OR A NUMBER for each answer.',
          items: [
            { q: 'Name: Daniel ___', answer: ['Hartley'], explain: 'Người gọi đánh vần: H-A-R-T-L-E-Y.' },
            { q: 'Address: ___ Mill Road, Westbridge', answer: ['42'], explain: '"It is 42 Mill Road, in Westbridge."' },
            { q: 'Occupation: ___', answer: ['nurse'], explain: '"I am a nurse at the city hospital."' },
            { q: 'Membership type: ___', answer: ['Flexi'], explain: 'Lễ tân gợi ý Flexi vì Daniel làm ca muộn; Daniel đồng ý.' },
            { q: 'Monthly cost: £ ___', answer: ['38', '38 pounds'], explain: 'Flexi là 38 bảng/tháng. 29 là giá gói Standard (bẫy).' },
            { q: 'Card ready on: ___', answer: ['Thursday'], explain: '"Your card will be ready on Thursday."' },
          ],
        },
        {
          type: 'mc',
          instruction: 'Choose the correct letter, A, B or C.',
          items: [
            { q: 'Which activity costs extra?', options: ['the gym', 'tennis', 'yoga classes'], answer: 'C', explain: '"Yoga classes, however, cost extra." Tennis được đặt sân miễn phí.' },
            { q: 'What must Daniel bring when he collects his card?', options: ['a passport photo', 'proof of address', 'a bank card'], answer: 'A', explain: '"Just bring a passport photo with you."' },
          ],
        },
      ],
    },
    {
      id: 'l2-greenfield-park',
      part: 2,
      level: 'intermediate',
      title: 'Greenfield Park Visitor Tour',
      context: 'Hướng dẫn viên giới thiệu bản đồ công viên cho du khách.',
      minutes: 8,
      speakers: { G: 'Guide' },
      transcript: [
        ['G', 'Welcome to Greenfield Park, everyone. We are standing at the main entrance, at the bottom of your map.'],
        ['G', 'Immediately on your right as you come in is the café. It serves hot food until four o clock, and snacks until closing time.'],
        ['G', 'Opposite the café, on your left, is the visitor centre, where you can pick up free trail guides.'],
        ['G', 'If you follow the main path north, you will reach the lake.'],
        ['G', 'On the west side of the lake, the side nearest the forest, you will find the boat hire.'],
        ['G', 'Across the water, on the east bank, there is a children’s playground.'],
        ['G', 'Please remember that dogs must be kept on a lead anywhere near the lake.'],
        ['G', 'Keep going past the lake and the path splits. Take the left fork and you will come to the rose garden, in the north west corner of the park.'],
        ['G', 'The right fork leads to the old observatory in the north east corner. I am afraid it is closed at the moment for repairs.'],
        ['G', 'And between the two, right at the top of the main path, there is a picnic area with tables and shade.'],
      ],
      groups: [
        {
          type: 'map',
          instruction: 'Label the map below. Choose the correct letter, A–G.',
          letters: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
          map: `<svg viewBox="0 0 420 300" role="img" aria-label="Bản đồ Greenfield Park">
            <rect x="2" y="2" width="416" height="296" rx="14" fill="#F5F8F3" stroke="#DCE3D8"/>
            <g fill="#DDE9DB">
              <circle cx="32" cy="100" r="16"/><circle cx="50" cy="128" r="18"/><circle cx="30" cy="160" r="17"/>
              <circle cx="52" cy="192" r="16"/><circle cx="30" cy="220" r="14"/>
            </g>
            <text x="40" y="250" font-size="11" fill="#6B7F6A" text-anchor="middle">Forest</text>
            <path d="M210 288 L210 60 M210 60 L120 42 M210 60 L300 42" stroke="#E6DCC8" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
            <ellipse cx="210" cy="145" rx="70" ry="40" fill="#DCE8F4" stroke="#B8CDE3"/>
            <text x="210" y="149" font-size="12" fill="#3E5F82" text-anchor="middle">Lake</text>
            <rect x="160" y="272" width="100" height="22" rx="6" fill="#1E3A5F"/>
            <text x="210" y="287" font-size="11" fill="#fff" text-anchor="middle">Main entrance</text>
            <g font-size="12" font-weight="600" text-anchor="middle" fill="#1E3A5F">
              <circle cx="130" cy="240" r="13" fill="#fff" stroke="#1E3A5F" stroke-width="1.5"/><text x="130" y="244">A</text>
              <circle cx="290" cy="240" r="13" fill="#fff" stroke="#1E3A5F" stroke-width="1.5"/><text x="290" y="244">B</text>
              <circle cx="112" cy="145" r="13" fill="#fff" stroke="#1E3A5F" stroke-width="1.5"/><text x="112" y="149">C</text>
              <circle cx="308" cy="145" r="13" fill="#fff" stroke="#1E3A5F" stroke-width="1.5"/><text x="308" y="149">D</text>
              <circle cx="96" cy="38" r="13" fill="#fff" stroke="#1E3A5F" stroke-width="1.5"/><text x="96" y="42">E</text>
              <circle cx="324" cy="38" r="13" fill="#fff" stroke="#1E3A5F" stroke-width="1.5"/><text x="324" y="42">F</text>
              <circle cx="210" cy="28" r="13" fill="#fff" stroke="#1E3A5F" stroke-width="1.5"/><text x="210" y="32">G</text>
            </g>
            <g transform="translate(386 258)" fill="#6B7A8C" font-size="10" text-anchor="middle">
              <path d="M0 -18 L5 -6 L-5 -6 Z"/><text x="0" y="6">N</text>
            </g>
          </svg>`,
          items: [
            { q: 'Visitor centre', answer: 'A', explain: 'Đối diện quán café, phía bên trái khi bước vào cổng.' },
            { q: 'Café', answer: 'B', explain: '"Immediately on your right as you come in is the café."' },
            { q: 'Boat hire', answer: 'C', explain: 'Bờ tây của hồ, phía gần rừng (Forest ở bên trái bản đồ).' },
            { q: 'Children’s playground', answer: 'D', explain: '"Across the water, on the east bank."' },
            { q: 'Rose garden', answer: 'E', explain: 'Rẽ nhánh trái, góc tây bắc công viên. F là đài quan sát, G là khu picnic.' },
          ],
        },
        {
          type: 'mc',
          instruction: 'Choose the correct letter, A, B or C.',
          items: [
            { q: 'Until what time does the café serve hot food?', options: ['2 p.m.', '4 p.m.', 'closing time'], answer: 'B', explain: 'Hot food đến 4 giờ; "until closing time" là cho snacks.' },
            { q: 'Why is the observatory closed?', options: ['It is being repaired.', 'It is booked for a private event.', 'It only opens in summer.'], answer: 'A', explain: '"It is closed at the moment for repairs."' },
          ],
        },
      ],
    },
    {
      id: 'l3-cycling-project',
      part: 3,
      level: 'intermediate',
      title: 'Research Project: Cycling in the City',
      context: 'Hai sinh viên thảo luận dự án nghiên cứu với giảng viên hướng dẫn.',
      minutes: 10,
      speakers: { T: 'Tutor', M: 'Maya', L: 'Leo' },
      transcript: [
        ['T', 'So, Maya and Leo, how is the research project on city cycling coming along?'],
        ['M', 'Quite well. We originally wanted to compare cycling in three cities, but we realised that was far too ambitious, so we have narrowed it down to just one.'],
        ['T', 'That is sensible. Which method are you using to collect your data?'],
        ['L', 'We thought about interviews, but they take so long to transcribe. In the end we chose an online questionnaire, because we can reach far more people that way.'],
        ['T', 'And have you thought about the main weakness of that approach?'],
        ['M', 'Yes. The people who choose to answer tend to be cyclists already, so our sample may be biased.'],
        ['T', 'Exactly. Now, how are you dividing the work?'],
        ['L', 'Maya is designing the questions, since she took a course on survey design last year.'],
        ['M', 'And Leo is handling the statistics. He is much better with spreadsheets than I am.'],
        ['T', 'Who is writing the literature review?'],
        ['M', 'We are going to share that one, half each.'],
        ['T', 'And the final presentation?'],
        ['L', 'Maya will give that. I get far too nervous speaking in front of an audience.'],
        ['T', 'All right. The deadline is the fourteenth, so I would like to see a draft by the first of the month.'],
      ],
      groups: [
        {
          type: 'mc',
          instruction: 'Choose the correct letter, A, B or C.',
          items: [
            { q: 'Why did the students change their original plan?', options: ['It was too ambitious.', 'Their tutor disapproved of it.', 'The data was not available.'], answer: 'A', explain: '"We realised that was far too ambitious."' },
            { q: 'Why did they choose an online questionnaire?', options: ['It is cheaper than interviews.', 'It reaches more people.', 'It is easier to analyse.'], answer: 'B', explain: '"Because we can reach far more people that way." Phỏng vấn bị loại vì tốn thời gian chép lại.' },
            { q: 'What weakness of their method do they mention?', options: ['a low response rate', 'a biased sample', 'unclear questions'], answer: 'B', explain: 'Người trả lời thường đã là người đi xe đạp → "our sample may be biased".' },
          ],
        },
        {
          type: 'match',
          instruction: 'Who will do each task? Choose the correct letter, A, B or C.',
          optionsTitle: 'People',
          options: [['A', 'Maya'], ['B', 'Leo'], ['C', 'Both Maya and Leo']],
          items: [
            { q: 'designing the questions', answer: 'A', explain: 'Maya từng học khóa survey design.' },
            { q: 'analysing the statistics', answer: 'B', explain: '"Leo is handling the statistics."' },
            { q: 'writing the literature review', answer: 'C', explain: '"We are going to share that one, half each."' },
            { q: 'giving the presentation', answer: 'A', explain: 'Leo ngại nói trước đám đông nên Maya trình bày.' },
          ],
        },
      ],
    },
    {
      id: 'l4-history-of-glass',
      part: 4,
      level: 'advanced',
      title: 'Lecture: A Short History of Glass',
      context: 'Bài giảng học thuật về lịch sử ngành chế tác thủy tinh.',
      minutes: 10,
      speakers: { P: 'Lecturer' },
      transcript: [
        ['P', 'Today I am going to talk about the history of glass making.'],
        ['P', 'The earliest manufactured glass objects we know of were beads, made in Mesopotamia around four and a half thousand years ago.'],
        ['P', 'Early glass was extremely expensive, and it was treated as a luxury, much like precious stones.'],
        ['P', 'The real breakthrough came in the first century B C, when craftsmen in the Roman Empire discovered glassblowing.'],
        ['P', 'This technique made production far quicker, and glass became an everyday material for drinking vessels and storage.'],
        ['P', 'In the Middle Ages, the most famous centre of production was the island of Murano, near Venice.'],
        ['P', 'Glassmakers were moved there partly to reduce the risk of fire in the city, and partly so that their secrets could be protected.'],
        ['P', 'Later, in the seventeenth century, an English glassmaker added lead to the mixture, which produced a heavier and more brilliant crystal.'],
        ['P', 'Finally, in the nineteen fifties, the float glass process was invented. Molten glass is poured onto a bed of liquid tin.'],
        ['P', 'This produces perfectly flat sheets, and it is still used to make almost all windows today.'],
      ],
      groups: [
        {
          type: 'gap',
          instruction: 'Complete the notes below. Write ONE WORD ONLY for each answer.',
          items: [
            { q: 'Earliest glass objects: ___ made in Mesopotamia', answer: ['beads'], explain: '"The earliest manufactured glass objects... were beads."' },
            { q: 'Early glass was regarded as a ___', answer: ['luxury'], explain: '"It was treated as a luxury."' },
            { q: '1st century BC: Romans discovered ___', answer: ['glassblowing', 'glass-blowing'], explain: '"Craftsmen in the Roman Empire discovered glassblowing."' },
            { q: 'Murano: glassmakers moved there to reduce the risk of ___', answer: ['fire'], explain: 'Lý do thứ nhất: giảm nguy cơ hỏa hoạn; lý do thứ hai: bảo vệ bí quyết.' },
            { q: '17th century: ___ was added to create brilliant crystal', answer: ['lead'], explain: '"An English glassmaker added lead to the mixture."' },
            { q: 'Float glass: molten glass is poured onto liquid ___', answer: ['tin'], explain: '"Poured onto a bed of liquid tin."' },
            { q: 'Float glass is used to make almost all ___', answer: ['windows'], explain: '"Still used to make almost all windows today."' },
          ],
        },
      ],
    },
  ],

  /* ---------------- READING ---------------- */
  reading: [
    {
      id: 'r1-urban-beekeeping',
      level: 'basic',
      title: 'The Return of the Urban Beekeeper',
      minutes: 20,
      paragraphs: [
        ['A', 'Ten years ago, the idea of keeping bees on the roof of an office building would have seemed eccentric. Today, rooftop hives can be found in London, Paris, New York and Tokyo, and many city councils actively encourage residents to take up the hobby. Supporters argue that urban beekeeping reconnects people with nature and helps to protect a species under threat.'],
        ['B', 'The decline of honeybees has been widely reported. Pesticides, disease and the loss of wild flowers in the countryside have all contributed to colony losses. Surprisingly, cities can offer bees a more varied diet than farmland. Parks, gardens and tree-lined streets provide a mix of flowers that bloom from early spring to late autumn, whereas large farms often grow a single crop that flowers for only a few weeks.'],
        ['C', 'However, some scientists warn that the trend may have gone too far. In parts of central London, there are now more than ten hives per square kilometre. Researchers at a British university found that in such areas there may not be enough flowers to feed all the bees. Honeybees also compete with wild bee species, which are often more important pollinators of native plants.'],
        ['D', 'For this reason, many conservation groups now suggest that people who want to help pollinators should plant flowers rather than install hives. Even a small window box can supply nectar, and leaving areas of grass uncut allows wild flowers to grow. Some cities have begun to create "bee corridors", chains of planted spaces that allow insects to travel safely across urban areas.'],
        ['E', 'Urban beekeeping is unlikely to disappear. Rooftop honey sells at high prices, and companies value hives as a visible sign of environmental responsibility. The challenge for city planners will be to ensure that the number of hives matches the amount of food available, so that both honeybees and wild species can thrive.'],
      ],
      groups: [
        {
          type: 'match',
          instruction: 'Choose the correct heading for each paragraph from the list of headings below.',
          optionsTitle: 'List of Headings',
          options: [
            ['i', 'A growing urban hobby'],
            ['ii', 'Why cities can suit bees'],
            ['iii', 'Concerns about overcrowding'],
            ['iv', 'Alternative ways to support insects'],
            ['v', 'Finding a sustainable balance'],
            ['vi', 'The long history of beekeeping'],
            ['vii', 'How honey is produced'],
          ],
          items: [
            { q: 'Paragraph A', answer: 'i', explain: 'Đoạn A mô tả việc nuôi ong trên mái nhà lan rộng ở nhiều thành phố.' },
            { q: 'Paragraph B', answer: 'ii', explain: 'Thành phố có nguồn hoa đa dạng hơn đất nông nghiệp.' },
            { q: 'Paragraph C', answer: 'iii', explain: '"more than ten hives per square kilometre" → quá tải, thiếu hoa.' },
            { q: 'Paragraph D', answer: 'iv', explain: 'Gợi ý trồng hoa thay vì đặt tổ ong, tạo "bee corridors".' },
            { q: 'Paragraph E', answer: 'v', explain: 'Thách thức: cân bằng số tổ ong với nguồn thức ăn.' },
          ],
        },
        {
          type: 'tfng',
          instruction: 'Do the following statements agree with the information given in the passage? Choose TRUE, FALSE or NOT GIVEN.',
          items: [
            { q: 'Some local governments encourage people to keep bees.', answer: 'TRUE', explain: 'Đoạn A: "many city councils actively encourage residents".' },
            { q: 'Bees in cities can find flowers over a longer period than bees on large farms.', answer: 'TRUE', explain: 'Đoạn B: hoa trong thành phố nở từ đầu xuân đến cuối thu; trang trại chỉ vài tuần.' },
            { q: 'Wild bees produce more honey than honeybees.', answer: 'NOT GIVEN', explain: 'Bài chỉ nói ong hoang dã thụ phấn quan trọng hơn, không nhắc sản lượng mật.' },
            { q: 'Parts of central London have fewer than five hives per square kilometre.', answer: 'FALSE', explain: 'Đoạn C: "more than ten hives per square kilometre".' },
          ],
        },
        {
          type: 'gap',
          instruction: 'Complete the sentences below. Choose NO MORE THAN TWO WORDS from the passage for each answer.',
          items: [
            { q: 'Large farms often grow only a single ___.', answer: ['crop'], explain: 'Đoạn B: "large farms often grow a single crop".' },
            { q: 'Leaving grass uncut allows ___ to grow.', answer: ['wild flowers', 'wildflowers'], explain: 'Đoạn D: "leaving areas of grass uncut allows wild flowers to grow".' },
            { q: 'Chains of planted spaces in cities are known as ___.', answer: ['bee corridors'], explain: 'Đoạn D: "bee corridors", chains of planted spaces.' },
          ],
        },
      ],
    },
    {
      id: 'r2-remote-work',
      level: 'advanced',
      title: 'Remote Work and the Future of the Office',
      minutes: 20,
      paragraphs: [
        ['A', 'When offices closed almost overnight in 2020, many managers expected productivity to collapse. It did not. Surveys conducted in several countries found that most employees working from home completed as much work as before, and some reported completing more. Yet the conclusion that the office is now obsolete is, in my view, premature.'],
        ['B', 'The benefits of remote work are real but unevenly distributed. Employees with long commutes gain hours each week, and parents value the flexibility to arrange work around school timetables. On the other hand, younger staff living in small, shared flats often find home working isolating and physically uncomfortable. It is a mistake to assume that a single policy can suit an entire workforce.'],
        ['C', 'What offices provide most effectively is not a place to complete individual tasks but a setting for unplanned interaction. Studies of large companies suggest that new ideas frequently emerge from casual conversations between colleagues in different departments. Video calls, which must be scheduled in advance, rarely reproduce these encounters. Companies that abandon physical workplaces entirely may therefore save on rent but lose a less visible source of innovation.'],
        ['D', 'Training is a further concern. Much professional knowledge is acquired informally, by watching experienced colleagues handle difficult clients or solve unexpected problems. Junior employees who rarely meet their managers in person miss these opportunities, and some research indicates that their skills develop more slowly as a result.'],
        ['E', 'The most likely outcome is a hybrid model, in which employees divide their week between home and office. To succeed, this arrangement requires careful design. If staff choose their office days independently, they may arrive to find that the colleagues they need to see are absent. Organisations that coordinate attendance, so that teams are present on the same days, appear to gain the advantages of both approaches.'],
      ],
      groups: [
        {
          type: 'ynng',
          instruction: 'Do the following statements agree with the claims of the writer? Choose YES, NO or NOT GIVEN.',
          items: [
            { q: 'Offices will soon no longer be necessary.', answer: 'NO', explain: 'Đoạn A: tác giả cho rằng kết luận văn phòng lỗi thời là "premature".' },
            { q: 'One remote work policy is unlikely to suit every employee.', answer: 'YES', explain: 'Đoạn B: "It is a mistake to assume that a single policy can suit an entire workforce."' },
            { q: 'Video calls are more tiring than face-to-face meetings.', answer: 'NOT GIVEN', explain: 'Bài chỉ nói video call phải lên lịch trước, không đề cập mức độ mệt mỏi.' },
            { q: 'Companies that close their offices completely may become less innovative.', answer: 'YES', explain: 'Đoạn C: "lose a less visible source of innovation".' },
          ],
        },
        {
          type: 'mc',
          instruction: 'Choose the correct letter, A, B, C or D.',
          items: [
            { q: 'According to paragraph B, which group may dislike working from home?', options: ['parents of school-age children', 'employees with long commutes', 'young staff in shared housing', 'senior managers'], answer: 'C', explain: '"younger staff living in small, shared flats often find home working isolating".' },
            { q: 'What does the writer say about junior employees?', options: ['They generally prefer remote work.', 'Their skills may develop more slowly.', 'They need more formal training courses.', 'They communicate better online.'], answer: 'B', explain: 'Đoạn D: "their skills develop more slowly as a result".' },
          ],
        },
        {
          type: 'summary',
          instruction: 'Complete the summary below. Choose ONE WORD ONLY from the passage for each answer.',
          title: 'The hybrid future',
          text: 'Working partly at home and partly in the office is expected to become the dominant [[0]]. However, this arrangement depends on careful [[1]]. When employees pick their office days independently, the [[2]] they need to meet may be absent. Organisations that coordinate [[3]] seem to gain the benefits of both approaches.',
          items: [
            { answer: ['model'], explain: '"The most likely outcome is a hybrid model".' },
            { answer: ['design'], explain: '"this arrangement requires careful design".' },
            { answer: ['colleagues'], explain: '"the colleagues they need to see are absent".' },
            { answer: ['attendance'], explain: '"Organisations that coordinate attendance".' },
          ],
        },
      ],
    },
  ],

  /* ---------------- WRITING ---------------- */
  writing: [
    {
      id: 'w1-internet-access',
      task: 1,
      title: 'Household Internet Access',
      prompt: 'The line graph below shows the percentage of households with internet access in three countries between 2005 and 2025. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
      chart: {
        type: 'line', unit: '%', max: 100,
        categories: ['2005', '2010', '2015', '2020', '2025'],
        series: [
          { name: 'Country A', values: [45, 62, 78, 88, 94] },
          { name: 'Country B', values: [20, 35, 55, 72, 85] },
          { name: 'Country C', values: [8, 18, 34, 58, 76] },
        ],
      },
      tips: [
        'Mở bài: paraphrase đề (households with internet access → the proportion of homes connected to the internet).',
        'Overview: cả ba nước đều tăng; Country A luôn cao nhất; Country C tăng nhanh nhất.',
        'Thân bài 1: so sánh số liệu năm 2005. Thân bài 2: xu hướng và số liệu năm 2025.',
        'Không đưa ý kiến cá nhân, không giải thích nguyên nhân.',
      ],
    },
    {
      id: 'w1-leisure-hours',
      task: 1,
      title: 'Leisure Activities by Age Group',
      prompt: 'The bar chart below shows the average number of hours per week that people in four age groups spent on four leisure activities in 2024. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.',
      chart: {
        type: 'bar', unit: 'hours',
        categories: ['16–24', '25–44', '45–64', '65+'],
        series: [
          { name: 'Social media', values: [14, 9, 5, 2] },
          { name: 'Sport', values: [5, 4, 3, 2] },
          { name: 'Reading', values: [2, 3, 4, 6] },
          { name: 'Watching TV', values: [6, 8, 11, 15] },
        ],
      },
      tips: [
        'Overview: mạng xã hội giảm dần theo tuổi, TV và đọc sách tăng theo tuổi.',
        'Nhóm số liệu theo xu hướng thay vì mô tả từng cột.',
        'Dùng cấu trúc so sánh: twice as many hours as, considerably more than, the least popular.',
      ],
    },
    {
      id: 'w2-free-university',
      task: 2,
      title: 'Free University Education',
      prompt: 'Some people believe that university education should be free for all students. Others think that students should pay for their own tuition. Discuss both views and give your own opinion.',
      tips: [
        'Dạng Discuss both views + opinion: nêu rõ quan điểm ở mở bài và kết bài.',
        'Body 1: lợi ích của giáo dục miễn phí (cơ hội công bằng, lợi ích xã hội).',
        'Body 2: lý do sinh viên nên trả phí (gánh nặng ngân sách, trách nhiệm cá nhân).',
        'Mỗi đoạn: topic sentence → giải thích → ví dụ cụ thể.',
      ],
    },
    {
      id: 'w2-private-cars',
      task: 2,
      title: 'Rising Car Use in Cities',
      prompt: 'In many cities, the use of private cars is increasing despite efforts to promote public transport. What are the causes of this problem, and what measures could be taken to address it?',
      tips: [
        'Dạng Causes – Solutions: một đoạn nguyên nhân, một đoạn giải pháp tương ứng.',
        'Nguyên nhân: giao thông công cộng kém tiện lợi, đô thị dàn trải, ô tô là biểu tượng địa vị.',
        'Giải pháp: phí ùn tắc, đầu tư tuyến cố định, quy hoạch đô thị nén.',
      ],
    },
    {
      id: 'w2-technology-sociable',
      task: 2,
      title: 'Technology and Social Life',
      prompt: 'Some people think that modern technology has made people less sociable. To what extent do you agree or disagree?',
      tips: [
        'Dạng Opinion: chọn lập trường rõ ràng (đồng ý / không đồng ý / đồng ý một phần).',
        'Mỗi đoạn thân bài bảo vệ một lý do chính cho lập trường.',
        'Tránh khái quát tuyệt đối (everyone, always); dùng hedging: tend to, in many cases.',
      ],
    },
  ],

  /* ---------------- SPEAKING ---------------- */
  speaking: [
    {
      id: 's1-hometown', part: 1, title: 'Hometown', prepTime: 0, answerTime: 30,
      questions: [
        'Where is your hometown?',
        'What do you like most about your hometown?',
        'Has your hometown changed much in recent years?',
        'Would you like to live there in the future? Why or why not?',
      ],
      vocab: [['bustling', 'nhộn nhịp'], ['laid-back', 'thư thái, chậm rãi'], ['coastal', 'ven biển'], ['undergo a transformation', 'thay đổi mạnh mẽ'], ['close-knit community', 'cộng đồng gắn bó']],
      structures: ['What I like most about it is …', 'It has changed beyond recognition since …', 'I would definitely consider moving back, mainly because …'],
    },
    {
      id: 's1-work-study', part: 1, title: 'Work or Studies', prepTime: 0, answerTime: 30,
      questions: [
        'Do you work or are you a student?',
        'Why did you choose this subject or job?',
        'What is the most difficult part of your studies or work?',
        'What do you plan to do after you finish?',
      ],
      vocab: [['major in', 'học chuyên ngành'], ['hands-on experience', 'kinh nghiệm thực tế'], ['demanding', 'đòi hỏi cao'], ['career prospects', 'triển vọng nghề nghiệp'], ['deadline-driven', 'chịu áp lực deadline']],
      structures: ['I am currently in my … year, majoring in …', 'The main reason I chose it is that …', 'Once I graduate, I am hoping to …'],
    },
    {
      id: 's1-reading', part: 1, title: 'Reading', prepTime: 0, answerTime: 30,
      questions: [
        'Do you enjoy reading?',
        'What kinds of things do you usually read?',
        'Do you prefer printed books or e-books?',
        'Did you read much when you were a child?',
      ],
      vocab: [['page-turner', 'cuốn sách cuốn hút'], ['non-fiction', 'sách phi hư cấu'], ['on the go', 'khi đang di chuyển'], ['eye strain', 'mỏi mắt'], ['bookworm', 'mọt sách']],
      structures: ['I would not call myself a bookworm, but …', 'I tend to go for … rather than …', 'Back when I was a kid, I used to …'],
    },
    {
      id: 's2-useful-skill', part: 2, title: 'A Useful Skill', prepTime: 60, answerTime: 120,
      cue: 'Describe a skill you learned that you think is useful.',
      bullets: ['what the skill is', 'when and how you learned it', 'how often you use it', 'and explain why you think it is useful.'],
      vocab: [['pick up a skill', 'học được một kỹ năng'], ['trial and error', 'thử và sai'], ['second nature', 'thành phản xạ'], ['transferable', 'có thể áp dụng nhiều nơi'], ['steep learning curve', 'giai đoạn học khó khăn ban đầu']],
      structures: ['I would like to talk about …, which I picked up when …', 'At first it was quite challenging because …', 'Looking back, I think it has been useful in two ways: firstly …, and secondly …'],
    },
    {
      id: 's2-memorable-place', part: 2, title: 'A Memorable Place', prepTime: 60, answerTime: 120,
      cue: 'Describe a place you visited that left a strong impression on you.',
      bullets: ['where it is', 'when you went there', 'what you did there', 'and explain why it left a strong impression on you.'],
      vocab: [['breathtaking', 'đẹp ngoạn mục'], ['off the beaten track', 'ít người biết đến'], ['soak up the atmosphere', 'tận hưởng bầu không khí'], ['picturesque', 'đẹp như tranh'], ['etched in my memory', 'khắc sâu trong ký ức']],
      structures: ['The place I have chosen to describe is …', 'What struck me most was …', 'It is still etched in my memory because …'],
    },
    {
      id: 's2-influential-person', part: 2, title: 'An Influential Person', prepTime: 60, answerTime: 120,
      cue: 'Describe a person who has influenced your choice of study or career.',
      bullets: ['who this person is', 'how you know them', 'what they did or said', 'and explain how they influenced your choice.'],
      vocab: [['role model', 'hình mẫu'], ['look up to', 'ngưỡng mộ'], ['open my eyes to', 'giúp tôi nhận ra'], ['mentor', 'người hướng dẫn'], ['set me on the path', 'định hướng con đường cho tôi']],
      structures: ['The person who has had the biggest influence on me is …', 'I still remember the moment when …', 'If it had not been for …, I would probably …'],
    },
    {
      id: 's3-skills-education', part: 3, title: 'Skills and Education', prepTime: 0, answerTime: 60,
      questions: [
        'Which skills do you think schools should teach but often do not?',
        'Is it better to learn skills from a teacher or by yourself online?',
        'How might the skills needed for work change in the next twenty years?',
      ],
      vocab: [['critical thinking', 'tư duy phản biện'], ['financial literacy', 'hiểu biết tài chính'], ['self-directed learning', 'tự học có định hướng'], ['automation', 'tự động hóa'], ['adaptability', 'khả năng thích nghi']],
      structures: ['That is an interesting question. I would say …', 'On the one hand …; on the other hand …', 'It is hard to predict, but I suspect that …'],
    },
    {
      id: 's3-travel-tourism', part: 3, title: 'Travel and Tourism', prepTime: 0, answerTime: 60,
      questions: [
        'Why do some people prefer to travel to places that are less well known?',
        'What problems can mass tourism cause for local communities?',
        'Should governments limit the number of tourists in popular places?',
      ],
      vocab: [['mass tourism', 'du lịch đại trà'], ['overcrowding', 'quá tải'], ['authentic', 'chân thực'], ['carrying capacity', 'sức chứa'], ['revenue', 'nguồn thu']],
      structures: ['There are a couple of reasons for this. The first is …', 'A good example of this is …', 'I would argue that a balanced approach is needed, because …'],
    },
    {
      id: 's3-role-models', part: 3, title: 'Role Models', prepTime: 0, answerTime: 60,
      questions: [
        'Who do young people tend to see as role models today?',
        'Do celebrities have a responsibility to behave well in public?',
        'Are parents still the most important influence on children?',
      ],
      vocab: [['influencer', 'người có sức ảnh hưởng'], ['set an example', 'làm gương'], ['public scrutiny', 'sự soi xét của công chúng'], ['impressionable', 'dễ bị ảnh hưởng'], ['upbringing', 'sự nuôi dạy']],
      structures: ['Generally speaking, young people tend to …', 'Whether they like it or not, …', 'While …, I still believe that …'],
    },
  ],

  /* ---------------- VOCABULARY ---------------- */
  vocabulary: [
    { id: 'v01', topic: 'Education', word: 'curriculum', pos: 'n', ipa: '/kəˈrɪkjələm/', vi: 'chương trình giảng dạy', syn: ['syllabus', 'programme of study'], ex: 'Coding has recently been added to the national curriculum.' },
    { id: 'v02', topic: 'Education', word: 'tuition', pos: 'n', ipa: '/tjuˈɪʃn/', vi: 'học phí; sự giảng dạy', syn: ['fees', 'instruction'], ex: 'Many students take part-time jobs to cover their tuition.' },
    { id: 'v03', topic: 'Education', word: 'literacy', pos: 'n', ipa: '/ˈlɪtərəsi/', vi: 'khả năng đọc viết', syn: ['reading ability', 'competence'], ex: 'Adult literacy rates have risen sharply over the past decade.' },
    { id: 'v04', topic: 'Education', word: 'vocational', pos: 'adj', ipa: '/vəʊˈkeɪʃənl/', vi: 'thuộc hướng nghiệp', syn: ['occupational', 'job-related'], ex: 'Vocational courses prepare students for specific trades.' },
    { id: 'v05', topic: 'Education', word: 'academic', pos: 'adj', ipa: '/ˌækəˈdemɪk/', vi: 'học thuật', syn: ['scholarly', 'educational'], ex: 'Her academic performance improved after she joined a study group.' },
    { id: 'v06', topic: 'Environment', word: 'sustainable', pos: 'adj', ipa: '/səˈsteɪnəbl/', vi: 'bền vững', syn: ['renewable', 'eco-friendly'], ex: 'Cities must find sustainable ways to manage waste.' },
    { id: 'v07', topic: 'Environment', word: 'emission', pos: 'n', ipa: '/iˈmɪʃn/', vi: 'khí thải; sự phát thải', syn: ['discharge', 'release'], ex: 'Carbon emissions from transport continue to rise.' },
    { id: 'v08', topic: 'Environment', word: 'biodiversity', pos: 'n', ipa: '/ˌbaɪəʊdaɪˈvɜːsəti/', vi: 'đa dạng sinh học', syn: ['variety of life'], ex: 'Wetlands support a remarkable level of biodiversity.' },
    { id: 'v09', topic: 'Environment', word: 'deforestation', pos: 'n', ipa: '/diːˌfɒrɪˈsteɪʃn/', vi: 'nạn phá rừng', syn: ['forest clearance', 'logging'], ex: 'Deforestation is a major cause of habitat loss.' },
    { id: 'v10', topic: 'Environment', word: 'conservation', pos: 'n', ipa: '/ˌkɒnsəˈveɪʃn/', vi: 'sự bảo tồn', syn: ['preservation', 'protection'], ex: 'Local volunteers run several conservation projects.' },
    { id: 'v11', topic: 'Technology', word: 'innovation', pos: 'n', ipa: '/ˌɪnəˈveɪʃn/', vi: 'sự đổi mới, sáng tạo', syn: ['invention', 'advance'], ex: 'Government funding can encourage innovation in small firms.' },
    { id: 'v12', topic: 'Technology', word: 'automation', pos: 'n', ipa: '/ˌɔːtəˈmeɪʃn/', vi: 'tự động hóa', syn: ['mechanisation'], ex: 'Automation has replaced many routine factory jobs.' },
    { id: 'v13', topic: 'Technology', word: 'obsolete', pos: 'adj', ipa: '/ˈɒbsəliːt/', vi: 'lỗi thời', syn: ['outdated', 'outmoded'], ex: 'Many skills become obsolete as technology changes.' },
    { id: 'v14', topic: 'Technology', word: 'surveillance', pos: 'n', ipa: '/səˈveɪləns/', vi: 'sự giám sát', syn: ['monitoring', 'observation'], ex: 'The use of surveillance cameras raises privacy concerns.' },
    { id: 'v15', topic: 'Technology', word: 'breakthrough', pos: 'n', ipa: '/ˈbreɪkθruː/', vi: 'bước đột phá', syn: ['discovery', 'milestone'], ex: 'The vaccine was a major medical breakthrough.' },
    { id: 'v16', topic: 'Health', word: 'sedentary', pos: 'adj', ipa: '/ˈsedntri/', vi: 'ít vận động', syn: ['inactive', 'desk-bound'], ex: 'A sedentary lifestyle increases the risk of heart disease.' },
    { id: 'v17', topic: 'Health', word: 'obesity', pos: 'n', ipa: '/əʊˈbiːsəti/', vi: 'bệnh béo phì', syn: ['excess weight'], ex: 'Childhood obesity has become a public health priority.' },
    { id: 'v18', topic: 'Health', word: 'nutrition', pos: 'n', ipa: '/njuˈtrɪʃn/', vi: 'dinh dưỡng', syn: ['nourishment', 'diet'], ex: 'Good nutrition is essential for children’s development.' },
    { id: 'v19', topic: 'Health', word: 'well-being', pos: 'n', ipa: '/ˌwel ˈbiːɪŋ/', vi: 'sức khỏe và hạnh phúc', syn: ['welfare', 'health'], ex: 'Regular exercise improves both physical and mental well-being.' },
    { id: 'v20', topic: 'Health', word: 'preventive', pos: 'adj', ipa: '/prɪˈventɪv/', vi: 'mang tính phòng ngừa', syn: ['precautionary'], ex: 'Preventive healthcare reduces long-term costs.' },
    { id: 'v21', topic: 'Work', word: 'productivity', pos: 'n', ipa: '/ˌprɒdʌkˈtɪvəti/', vi: 'năng suất', syn: ['efficiency', 'output'], ex: 'Flexible hours can lead to higher productivity.' },
    { id: 'v22', topic: 'Work', word: 'incentive', pos: 'n', ipa: '/ɪnˈsentɪv/', vi: 'sự khuyến khích, ưu đãi', syn: ['motivation', 'reward'], ex: 'Tax incentives encourage companies to invest locally.' },
    { id: 'v23', topic: 'Work', word: 'workforce', pos: 'n', ipa: '/ˈwɜːkfɔːs/', vi: 'lực lượng lao động', syn: ['staff', 'labour force'], ex: 'Women now make up almost half of the workforce.' },
    { id: 'v24', topic: 'Work', word: 'commute', pos: 'v/n', ipa: '/kəˈmjuːt/', vi: 'đi lại (đến nơi làm việc)', syn: ['travel to work'], ex: 'Remote work has eliminated the daily commute for many people.' },
    { id: 'v25', topic: 'Work', word: 'flexible', pos: 'adj', ipa: '/ˈfleksəbl/', vi: 'linh hoạt', syn: ['adaptable', 'adjustable'], ex: 'Parents often look for jobs with flexible working hours.' },
    { id: 'v26', topic: 'Society', word: 'urbanisation', pos: 'n', ipa: '/ˌɜːbənaɪˈzeɪʃn/', vi: 'đô thị hóa', syn: ['urban growth'], ex: 'Rapid urbanisation has put pressure on housing.' },
    { id: 'v27', topic: 'Society', word: 'inequality', pos: 'n', ipa: '/ˌɪnɪˈkwɒləti/', vi: 'sự bất bình đẳng', syn: ['disparity', 'imbalance'], ex: 'Income inequality has widened in many countries.' },
    { id: 'v28', topic: 'Society', word: 'diversity', pos: 'n', ipa: '/daɪˈvɜːsəti/', vi: 'sự đa dạng', syn: ['variety', 'range'], ex: 'The city is known for its cultural diversity.' },
    { id: 'v29', topic: 'Society', word: 'infrastructure', pos: 'n', ipa: '/ˈɪnfrəstrʌktʃə(r)/', vi: 'cơ sở hạ tầng', syn: ['facilities', 'public works'], ex: 'Investment in infrastructure creates jobs.' },
    { id: 'v30', topic: 'Society', word: 'welfare', pos: 'n', ipa: '/ˈwelfeə(r)/', vi: 'phúc lợi', syn: ['social security', 'aid'], ex: 'The government increased spending on welfare programmes.' },
  ],
};

/* Tiêu chí chấm chính thức (mô tả rút gọn) */
const CRITERIA = {
  writing1: [
    { key: 'ta', name: 'Task Achievement', desc: 'Có overview rõ ràng, chọn và báo cáo đặc điểm chính, so sánh số liệu chính xác.' },
    { key: 'cc', name: 'Coherence and Cohesion', desc: 'Sắp xếp thông tin logic, chia đoạn hợp lý, dùng từ nối linh hoạt và chính xác.' },
    { key: 'lr', name: 'Lexical Resource', desc: 'Từ vựng mô tả xu hướng đa dạng, chính xác; ít lỗi chính tả.' },
    { key: 'gra', name: 'Grammatical Range and Accuracy', desc: 'Kết hợp câu đơn và câu phức; phần lớn câu không có lỗi.' },
  ],
  writing2: [
    { key: 'tr', name: 'Task Response', desc: 'Trả lời đầy đủ mọi phần của đề, lập trường rõ ràng, ý được phát triển và có ví dụ.' },
    { key: 'cc', name: 'Coherence and Cohesion', desc: 'Mỗi đoạn có một ý trung tâm, liên kết mạch lạc giữa câu và đoạn.' },
    { key: 'lr', name: 'Lexical Resource', desc: 'Từ vựng rộng, dùng collocation tự nhiên, ít lặp từ.' },
    { key: 'gra', name: 'Grammatical Range and Accuracy', desc: 'Đa dạng cấu trúc, kiểm soát tốt ngữ pháp và dấu câu.' },
  ],
  speaking: [
    { key: 'fc', name: 'Fluency and Coherence', desc: 'Nói trôi chảy, ít ngập ngừng, ý được nối mạch lạc.' },
    { key: 'lr', name: 'Lexical Resource', desc: 'Dùng từ vựng linh hoạt, có idiom/collocation phù hợp, biết diễn đạt lại.' },
    { key: 'gra', name: 'Grammatical Range and Accuracy', desc: 'Kết hợp câu đơn và câu phức, lỗi không gây khó hiểu.' },
    { key: 'p', name: 'Pronunciation', desc: 'Phát âm rõ, trọng âm và ngữ điệu tự nhiên, dễ nghe.' },
  ],
};
