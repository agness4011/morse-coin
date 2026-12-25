// Localized text order: Korean, English, Japanese, Simplified Chinese.
export type Copy = readonly [string,string,string,string];
export const terms = [
  {code:"CQ", group:"call", text:["일반 호출. 주파수를 듣는 어느 무선국이든 응답해 달라는 뜻입니다.","General call inviting any listening station to reply.","受信中のどの局にも応答を求める一般呼び出し。","向所有收听电台发出的普遍呼叫。"]},
  {code:"DE", group:"call", text:["발신국 표시. DE 뒤에 자신의 호출부호를 붙입니다.","From this station. Follow DE with your call sign.","送信局を示し、後に自局の呼出符号を付けます。","表示发信方，后接本台呼号。"]},
  {code:"K", group:"call", text:["송신을 마치고 상대의 응답을 기다립니다.","Invitation to transmit. The other station may reply.","送信を終えて応答を待ちます。","请对方开始发报。"]},
  {code:"R", group:"call", text:["전문을 수신했다는 확인입니다.","Acknowledges receipt of a message.","電文を受信したことを示します。","确认收到报文。"]},
  {code:"AGN", group:"call", text:["잘 듣지 못한 내용을 다시 보내 달라는 요청입니다.","Again. Please repeat the transmission.","もう一度送ってください。","请再发送一次。"]},
  {code:"PSE", group:"call", text:["요청을 정중하게 만드는 말입니다. PSE QRS는 천천히 보내 달라는 뜻입니다.","Please. PSE QRS asks for a slower speed.","お願いします。PSE QRS は速度を下げてほしい時に使います。","请。PSE QRS 表示请慢一点发报。"]},
  {code:"TNX", group:"call", text:["고맙다는 뜻으로 교신이나 응답에 감사를 표합니다.","Thanks for the contact or reply.","交信や応答へのお礼。","感谢对方联络或回应。"]},
  {code:"73", group:"call", text:["교신을 마칠 때 좋은 하루를 기원하는 인사입니다.","Best regards, often used at the end of a contact.","交信の終わりによく使う挨拶。","联络结束时常用的祝福语。"]},
  {code:"DX", group:"call", text:["원거리 통신 또는 먼 곳의 무선국을 뜻합니다.","Long-distance communication or a distant station.","遠距離通信や遠方の無線局。","远距离通信或远方电台。"]},
  {code:"RST", group:"call", text:["신호 보고. 가독성(R)·강도(S)·음질(T)을 순서대로 알립니다.","Signal report for readability, strength and tone, in that order.","了解度・信号強度・音調を順に伝える信号レポート。","依次报告可读度、信号强度和音调。"]},
  {code:"QSO", group:"q", text:["교신. 두 무선국 사이에 이뤄진 무선 연락입니다.","A radio contact between stations.","無線局間の交信。","电台之间的一次联络。"]},
  {code:"QSL", group:"q", text:["수신 확인. QSL 카드는 교신 사실을 확인하는 카드입니다.","Acknowledgment. A QSL card confirms a contact.","受信確認。QSLカードは交信を証明するカードです。","确认收到。QSL卡用于确认联络。"]},
  {code:"QTH", group:"q", text:["무선국의 위치. QTH?로 상대국의 위치를 묻습니다.","Station location. QTH? asks where the other station is.","局の所在地。QTH? で相手局の位置を尋ねます。","电台位置。QTH? 用来询问对方位置。"]},
  {code:"QRL?", group:"q", text:["이 주파수를 사용 중인지 묻습니다. 호출하기 전에 쓰입니다.","Is this frequency in use? Ask before calling.","この周波数は使用中ですか。呼び出す前に確認します。","这个频率有人使用吗？呼叫前先询问。"]},
  {code:"QRZ?", group:"q", text:["누가 나를 호출했는지 묻습니다.","Who is calling me?","どなたが私を呼んでいますか。","谁在呼叫我？"]},
  {code:"QRM", group:"q", text:["다른 무선국 등에서 발생한 혼신입니다.","Interference from other transmissions.","他の無線局などからの混信。","来自其他电台等的干扰。"]},
  {code:"QRN", group:"q", text:["번개 등 자연 현상으로 생기는 공전 잡음입니다.","Atmospheric noise, for example from lightning.","雷などによる空電雑音。","由雷电等引起的大气噪声。"]},
  {code:"QSB", group:"q", text:["페이딩. 수신하는 신호의 세기가 변하는 현상입니다.","Fading. The received signal varies in strength.","フェージング。受信信号の強さが変化します。","衰落。接收信号强度发生变化。"]},
  {code:"QRS", group:"q", text:["모스부호 송신 속도를 낮춰 달라는 요청입니다.","Please send Morse more slowly.","もっとゆっくり打ってください。","请降低发报速度。"]},
  {code:"QRQ", group:"q", text:["모스부호를 더 빠르게 보내 달라는 요청입니다.","Please send faster.","もっと速く打ってください。","请加快发报速度。"]},
  {code:"QSY", group:"q", text:["다른 주파수로 옮기자는 뜻입니다.","Change to another frequency.","別の周波数に移ります。","改用其他频率。"]},
  {code:"QRT", group:"q", text:["송신 중지. 운용을 마칠 때도 사용합니다.","Stop transmitting. Also used when going off air.","送信停止。運用終了時にも使います。","停止发射，也用于结束操作。"]},
  {code:"QRP", group:"q", text:["송신 출력을 줄여 달라는 요청 또는 저출력 운용을 말합니다.","Reduce power. Also refers to low-power operation.","送信出力を下げること。小電力運用も指します。","请降低发射功率，也指低功率操作。"]},
  {code:"CW", group:"tech", text:["연속파. 아마추어 무선에서는 반송파를 켜고 끄는 모스 통신을 흔히 가리킵니다.","Continuous wave. Often refers to Morse sent by keying a carrier on and off.","連続波。搬送波を断続するモールス通信を指すことが多いです。","连续波。常指以载波通断传送的摩尔斯电码通信。"]},
  {code:"FM", group:"tech", text:["주파수 변조. 전달할 신호에 따라 반송파의 주파수를 바꿉니다.","Frequency modulation varies the carrier frequency with the signal.","周波数変調。信号に応じて搬送波の周波数を変えます。","调频。载波频率随信号变化。"]},
  {code:"SSB", group:"tech", text:["단측파대. 한쪽 측파대만 전송하며 단파 음성 교신에 많이 씁니다.","Single sideband. Common in HF voice contacts.","単側波帯。短波の音声交信でよく使われます。","单边带。常用于短波语音通信。"]},
  {code:"HF", group:"tech", text:["단파 대역. 3~30 MHz로 전리층을 통한 장거리 통신에 이용합니다.","High frequency, 3–30 MHz. Supports long paths via the ionosphere.","短波帯。3～30 MHz。電離層を利用する遠距離通信に使われます。","高频，3–30 MHz。可通过电离层进行远距离通信。"]},
  {code:"VHF", group:"tech", text:["초단파 대역. 30~300 MHz로 지역 교신 등에 씁니다.","Very high frequency, 30–300 MHz. Often used for local contacts.","超短波帯。30～300 MHz。地域の交信などに使います。","甚高频，30–300 MHz。常用于本地通信。"]},
  {code:"UHF", group:"tech", text:["극초단파 대역. 300 MHz~3 GHz로 중계기 교신 등에도 이용합니다.","Ultra high frequency, 300 MHz–3 GHz. Used for repeater contacts among other things.","極超短波帯。300 MHz～3 GHz。中継局経由の交信などに使います。","特高频，300 MHz–3 GHz。可用于中继通信。"]},
  {code:"TX", group:"tech", text:["송신. 무선 신호를 내보내거나 송신기를 가리킵니다.","Transmit or transmitter.","送信または送信機。","发射或发射机。"]},
  {code:"RX", group:"tech", text:["수신. 무선 신호를 받거나 수신기를 가리킵니다.","Receive or receiver.","受信または受信機。","接收或接收机。"]},
  {code:"WPM", group:"tech", text:["분당 단어 수. 모스부호 송수신 속도를 나타내는 단위입니다.","Words per minute, a measure of Morse speed.","毎分の語数。モールス通信の速度を表す単位です。","每分钟单词数，用于表示摩尔斯电码速度。"]},
] as const;

export const stations = [
  {
    region:"KR", grade:"제3급 아마추어무선기사(전신급)",
    qualify:["KCA에서 시험 일정과 응시 조건을 확인하세요. 모스 교신이 목표라면 전신급의 운용 범위를 확인하고 시험 합격 후 자격증을 신청하세요.","Check KCA exam dates and eligibility. For Morse, review the telegraph grade privileges, pass the exam and request your certificate.","KCAで日程と受験条件を確認。モールス運用には電信級の範囲を確認し、合格後に資格証を申請します。","在KCA确认考试日期及报考条件。若要使用摩尔斯电码，请核对电报级权限，通过考试后申请资格证。"],
    open:["무선기기 제원과 설치 장소 등 신청 자료를 준비해 전자민원센터나 관할 전파관리소에 개설 허가를 신청하세요. 검사 대상 여부와 허가된 호출부호를 확인하세요.","Prepare equipment and site details. Apply through the civil service portal or regional radio office. Check inspection requirements and your assigned call sign.","機器の仕様と設置場所を用意し、電子窓口または管轄の電波管理所へ開局を申請。検査の要否と呼出符号を確認します。","准备设备参数和台址资料，通过电子服务平台或当地无线电管理所申请设台许可，核实检查要求及呼号。"],
    links:[["KCA","https://www.cq.or.kr/qh_quagm02_003.do"],["CRMS","https://www.crms.go.kr/lay1/bbs/S1T123C131/A/23/view.do?article_seq=10498"],["전자민원센터","https://www.emsit.go.kr/"]],
  },
  {
    region:"JP", grade:"第四級アマチュア無線技士",
    qualify:["국가시험 또는 인정 강습과 수료시험을 거쳐 무선종사자 면허를 신청하세요. 4급은 입문 예시이며 모스 전신 운용은 3급 이상을 확인하세요.","Pass the national exam or an approved course and final test. Apply for the operator licence. Class 4 is introductory. For Morse telegraphy check Class 3 or higher.","国家試験または養成課程の修了試験に合格し、無線従事者免許を申請。入門は4級、モールス電信は3級以上を確認してください。","通过国家考试或认可培训的结业考试后申请操作员执照。四级适合入门，摩尔斯电报请查看三级及以上资格。"],
    open:["무전기의 기술기준 적합 증명번호를 확인하세요. 필요하면 보증 절차를 거쳐 관할 종합통신국에 별도로 개국 신청을 하고 무선국 면허를 확인하세요.","Check the equipment certification number or obtain a guarantee if required. File a separate station application with the regional bureau and verify the station licence.","技適番号を確認し、必要に応じて保証を受けます。管轄の総合通信局に開局申請を行い、無線局免許を確認します。","核对设备认证编号，必要时办理保证手续。另向当地综合通信局申请开台并确认电台执照。"],
    links:[["JARL · 資格","https://www.jarl.org/Japanese/6_Hajimeyo/6-1-8.htm"],["JARL · 開局","https://www.jarl.org/Japanese/6_Hajimeyo/shinsei.html"]],
  },
  {
    region:"CN", grade:"中国大陆 · A 类",
    qualify:["지역 무선전관리기관이 안내하는 A급 조작기술능력 평가에 신청하고 합격 증명을 받으세요.","Register for a local Class A operating assessment in mainland China and obtain proof of passing.","中国本土の現地無線管理機関でA類の操作技術能力試験を確認し、合格証明を取得します。","在中国大陆按当地无线电管理机构通知参加A类操作技术能力验证并取得合格证明。"],
    open:["신분·자격 증빙, 장비 정보와 운용 장소를 준비하세요. 출력과 설치 지역에 따라 관할 기관을 확인하고 전파국 면허와 호출부호를 신청하세요.","Prepare identification, qualification, equipment and location details. Check which authority handles your power level and location, then apply for a station licence and call sign.","身分・資格証明、設備と設置場所の情報を用意。出力と地域に応じた機関に局免許と呼出符号を申請します。","准备身份证明、能力证明、设备及台址信息。根据功率和地区确认受理机构，申请电台执照及呼号。"],
    links:[["工信部","https://www.miit.gov.cn/gyhxxhb/jgsj/cyzcyfgs/bmgz/wxdl/art/2024/art_9a2dba77d86942cebd1e9cbacd2d4b20.html"]],
  },
  {
    region:"US", grade:"Technician",
    qualify:["FCC CORES에서 등록번호(FRN)를 발급받고 공인 시험관이 진행하는 Technician 시험에 응시하세요.","Obtain an FRN through FCC CORES and take the Technician exam with volunteer examiners.","FCC CORESでFRNを取得し、認定試験員によるTechnician試験を受けます。","通过FCC CORES获取FRN，参加由志愿考官组织的Technician考试。"],
    open:["시험기관이 합격 자료를 제출한 뒤 FCC 납부 안내를 따르세요. ULS에서 운용자·무선국 통합 면허와 호출부호가 발급됐는지 확인하세요.","After the examiner team files your results, follow FCC payment instructions. Confirm the combined operator and station grant and call sign in ULS.","試験結果の提出後、FCCの案内に従い納付。ULSで従事者・局の一体型免許と呼出符号を確認します。","考官提交成绩后按FCC通知缴费。在ULS确认操作员与电台联合执照和呼号。"],
    links:[["ARRL","https://www.arrl.org/getting-licensed"],["FRN","https://www.arrl.org/cores-uls-registration"],["FCC fees","https://www.arrl.org/FCC-Application-Fee"]],
  },
  {
    region:"GB", grade:"Foundation",
    qualify:["RSGB에서 Foundation 시험 일정을 선택하고 합격 후 응시자 번호를 준비하세요.","Book and pass the RSGB Foundation exam. Keep your candidate number.","RSGBのFoundation試験を予約し、合格後に受験番号を用意します。","预约并通过RSGB的Foundation考试，保留考生编号。"],
    open:["Ofcom 계정을 만들어 아마추어 무선 면허를 신청하세요. 발급된 면허에서 호출부호와 운용 조건을 확인하세요.","Create an Ofcom account and apply for an amateur licence. Check your call sign and licence conditions.","Ofcomアカウントを作成し、アマチュア無線免許を申請。呼出符号と運用条件を確認します。","创建Ofcom账号并申请业余无线电执照，核对呼号及使用条件。"],
    links:[["RSGB","https://rsgb.org/main/clubs-training/for-students/foundation/"],["Ofcom","https://www.ofcom.org.uk/siteassets/resources/documents/manage-your-licence/amateur/amateur_radio_licence_guidance_for_licensees.pdf"]],
  },
  {
    region:"CA", grade:"Basic",
    qualify:["ISED 공인 시험관을 찾아 Basic 시험을 예약하고 합격하세요.","Arrange and pass a Basic exam with an ISED-accredited examiner.","ISED認定試験員にBasic試験を申し込み、合格します。","联系ISED认证考官，预约并通过Basic考试。"],
    open:["시험관이 성적을 등록하면 이메일로 받은 인증 키로 ISED에서 자격증과 최초 호출부호를 신청하세요. 취득한 자격 범위를 확인하세요.","Once results are filed, use the emailed key to request your certificate and initial call sign from ISED. Check your privileges.","成績登録後、メールの認証キーでISEDに資格証と最初の呼出符号を申請。運用範囲を確認します。","成绩提交后，用邮件收到的认证密钥向ISED申请证书及初始呼号，核对操作权限。"],
    links:[["ISED","https://ised-isde.canada.ca/site/amateur-radio-operator-certificate-services/en/amateurs-and-clubs"]],
  },
  {
    region:"AU", grade:"Foundation",
    qualify:["ACMA 공인 평가자에게 Foundation 평가를 신청하고 합격 후 자격 인정서를 신청하세요.","Pass the Foundation assessments with an accredited assessor and request ACMA recognition.","認定評価者のFoundation試験に合格し、ACMAに資格認定を申請します。","通过认可考官的Foundation考核，向ACMA申请资格认可。"],
    open:["ACMA에 호출부호를 신청하세요. 일반 아마추어국은 개별 면허 대신 공통 면허인 Class Licence의 자격별 조건을 따릅니다.","Apply to ACMA for a call sign. Ordinary amateur stations operate under the class licence conditions for their qualification.","ACMAに呼出符号を申請。一般のアマチュア局は資格に応じた包括免許の条件に従います。","向ACMA申请呼号。普通业余电台按资格遵守类别执照的条件。"],
    links:[["ACMA","https://www.acma.gov.au/qualifications-operate-amateur-radio"],["Call signs","https://www.acma.gov.au/amateur-radio-call-signs"],["Class licence","https://www.acma.gov.au/amateur-class-licence"]],
  },
  {
    region:"DE", grade:"Klasse N",
    qualify:["연방네트워크청에서 N·E·A 등급의 범위를 확인하고 원하는 등급의 시험을 신청하세요.","Check N, E and A privileges and register for the appropriate Bundesnetzagentur exam.","連邦ネットワーク庁でN・E・Aの運用範囲を確認し、希望の試験に申し込みます。","向联邦网络局查询N、E、A类权限并报名相应考试。"],
    open:["합격 증명을 갖춰 아마추어 무선 운용 허가와 개인 호출부호 배정을 신청하세요. 등급별 주파수와 출력 제한을 확인하세요.","Use the exam certificate to apply for operating authorisation and a personal call sign. Check band and power limits.","合格証明で運用許可と個人呼出符号を申請し、周波数と出力の制限を確認します。","凭合格证明申请操作许可及个人呼号，确认频段及功率限制。"],
    links:[["Bundesnetzagentur","https://www.bundesnetzagentur.de/Amateurfunk"]],
  },
] as const;

export const history = [
  {
    year:1844, title:["모스의 유선 전신","Morse’s wired telegraph","モールスの有線電信","莫尔斯有线电报"],
    text:["모스는 전선을 통해 부호로 메시지를 보냈습니다. 훗날 무선 전신에서도 짧고 긴 신호로 글자를 구별하는 원리가 이어졌습니다.","Morse sent a coded message over a wire. Radio telegraphy later used the same idea of short and long signals.","モールスは電線を通して符号で通信しました。短点と長点で文字を区別する考え方は無線電信にも引き継がれます。","莫尔斯通过电线发送编码消息。后来无线电报也沿用了以长短信号区分字符的原理。"],
    source:"https://www.itu.int/en/history/pages/ITUsHistory.aspx",
  },
  {
    year:1899, title:["영국 해협을 건넌 전파","Across the English Channel","英仏海峡を越えた電波","跨越英吉利海峡"],
    text:["마르코니가 영국 해협을 가로질러 무선 메시지를 보냈습니다. 바다를 건너는 두 지점을 전선 없이 연결한 실험입니다.","Marconi sent a radio message across the English Channel, linking two shores without a wire.","マルコーニが英仏海峡を越えて無線でメッセージを送り、電線なしで両岸を結びました。","马可尼以无线电跨越英吉利海峡发送消息，无需电线即可联通两岸。"],
    source:"https://www.itu.int/en/history/Pages/HistoricalFiguresInTelecommunications.aspx",
  },
  {
    year:1901, title:["대서양 너머의 신호","A transatlantic signal","大西洋を越える信号","跨大西洋的信号"],
    text:["마르코니는 영국 콘월에서 보낸 신호를 뉴펀들랜드에서 수신했다고 발표했습니다.","Marconi reported receiving a signal in Newfoundland sent from Cornwall, England.","マルコーニは英国コーンウォールからの信号をニューファンドランドで受信したと発表しました。","马可尼宣布在纽芬兰收到了从英国康沃尔发出的信号。"],
    source:"https://www.itu.int/en/history/Pages/HistoricalFiguresInTelecommunications.aspx",
  },
  {
    year:1906, title:["국제 무선전신 협약","Shared rules at sea","国際無線電信条約","国际无线电报公约"],
    text:["베를린에 모인 30개국이 첫 국제 무선전신 협약을 마련했습니다. 해상 무선 통신에 국제적인 규칙이 생겼습니다.","Thirty countries met in Berlin to draw up the first International Radiotelegraph Convention for maritime communications.","ベルリンに30か国が集まり、海上通信のための最初の国際無線電信条約をまとめました。","30个国家在柏林制定首个国际无线电报公约，为海上通信建立共同规则。"],
    source:"https://www.itu.int/en/history/Pages/FocusOnRadiocommunication.aspx",
  },
  {
    year:1927, title:["국제 기술 협력","Radio standards","無線技術の国際協力","无线电技术合作"],
    text:["워싱턴 회의에서 국제무선통신자문위원회(CCIR)가 출범했습니다. 무선 기술과 운용 문제를 공동 연구하고 권고안을 만드는 역할을 맡았습니다.","The Washington conference established the CCIR to study radio engineering and operation and recommend shared practices.","ワシントン会議でCCIRが設立され、無線の技術と運用について研究し勧告をまとめる役割を担いました。","华盛顿会议成立国际无线电咨询委员会（CCIR），研究无线电技术和操作并提出建议。"],
    source:"https://www.itu.int/en/history/Pages/FocusOnRadiocommunication.aspx",
  },
  {
    year:1957, title:["궤도에서 들려온 신호","Signals from orbit","軌道上からの信号","来自轨道的信号"],
    text:["첫 인공위성 스푸트니크 1호가 반복해서 전파를 보냈습니다. 지상에서는 위성이 지나갈 때 수신기로 그 신호를 들을 수 있었습니다.","Sputnik 1, the first artificial satellite, transmitted repeated beeps that radio listeners could pick up as it passed overhead.","初の人工衛星スプートニク1号は繰り返し信号を送り、地上の受信機でその通過を聞き取ることができました。","首颗人造卫星斯普特尼克一号不断发出信号，经过上空时地面听众能用接收机听到它。"],
    source:"https://www.nasa.gov/history/sputnik/sputorig.html",
  },
  {
    year:2021, title:["5G 무선 접속 표준","5G radio interfaces","5Gの無線規格","5G无线接口"],
    text:["ITU가 IMT-2020의 지상 무선 접속 방식을 명시한 첫 M.2150 권고를 발표했습니다. 오늘날 휴대전화도 정해진 규칙으로 기지국과 신호를 주고받습니다.","ITU published the first M.2150 specifications for terrestrial IMT-2020 radio interfaces. These rules describe how 5G devices communicate with base stations.","ITUがIMT-2020の地上無線インターフェースを定める最初の勧告M.2150を発表。5G端末と基地局の通信方式を記述しています。","国际电联发布首版M.2150建议书，规定IMT-2020地面无线接口，描述5G设备与基站间的通信方式。"],
    source:"https://www.itu.int/rec/R-REC-M.2150-0-202102-S/en",
  },
] as const;
