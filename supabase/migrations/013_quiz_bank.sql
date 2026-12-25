-- New hard questions carry their own translations. Older prompts keep the app dictionary.
begin;
alter table duel.questions add column translations jsonb;
create unique index quiz_answer_unique on duel.questions(answer) where difficulty='hard';
create unique index quiz_prompt_unique on duel.questions(prompt) where difficulty='hard';

insert into duel.questions(difficulty, prompt, answer, translations) values
  ('hard','대한민국의 수도는?','SEOUL','{"en":"What is the capital of South Korea?","ja":"韓国の首都は？","zh-CN":"韩国的首都是哪里？"}'::jsonb),
  ('hard','일본의 수도는?','TOKYO','{"en":"What is the capital of Japan?","ja":"日本の首都は？","zh-CN":"日本的首都是哪里？"}'::jsonb),
  ('hard','이탈리아의 수도는?','ROME','{"en":"What is the capital of Italy?","ja":"イタリアの首都は？","zh-CN":"意大利的首都是哪里？"}'::jsonb),
  ('hard','독일의 수도는?','BERLIN','{"en":"What is the capital of Germany?","ja":"ドイツの首都は？","zh-CN":"德国的首都是哪里？"}'::jsonb),
  ('hard','영국의 수도는?','LONDON','{"en":"What is the capital of the United Kingdom?","ja":"イギリスの首都は？","zh-CN":"英国的首都是哪里？"}'::jsonb),
  ('hard','스페인의 수도는?','MADRID','{"en":"What is the capital of Spain?","ja":"スペインの首都は？","zh-CN":"西班牙的首都是哪里？"}'::jsonb),
  ('hard','캐나다의 수도는?','OTTAWA','{"en":"What is the capital of Canada?","ja":"カナダの首都は？","zh-CN":"加拿大的首都是哪里？"}'::jsonb),
  ('hard','이집트의 수도는?','CAIRO','{"en":"What is the capital of Egypt?","ja":"エジプトの首都は？","zh-CN":"埃及的首都是哪里？"}'::jsonb),
  ('hard','그리스의 수도는?','ATHENS','{"en":"What is the capital of Greece?","ja":"ギリシャの首都は？","zh-CN":"希腊的首都是哪里？"}'::jsonb),
  ('hard','태국의 수도는?','BANGKOK','{"en":"What is the capital of Thailand?","ja":"タイの首都は？","zh-CN":"泰国的首都是哪里？"}'::jsonb),
  ('hard','원소 기호 Fe에 해당하는 원소는?','IRON','{"en":"Which element has the symbol Fe?","ja":"元素記号がFeの元素は？","zh-CN":"元素符号为Fe的元素是什么？"}'::jsonb),
  ('hard','원소 기호 Ag에 해당하는 원소는?','SILVER','{"en":"Which element has the symbol Ag?","ja":"元素記号がAgの元素は？","zh-CN":"元素符号为Ag的元素是什么？"}'::jsonb),
  ('hard','원소 기호 C에 해당하는 원소는?','CARBON','{"en":"Which element has the symbol C?","ja":"元素記号がCの元素は？","zh-CN":"元素符号为C的元素是什么？"}'::jsonb),
  ('hard','원소 기호 Cu에 해당하는 원소는?','COPPER','{"en":"Which element has the symbol Cu?","ja":"元素記号がCuの元素は？","zh-CN":"元素符号为Cu的元素是什么？"}'::jsonb),
  ('hard','원소 기호 He에 해당하는 원소는?','HELIUM','{"en":"Which element has the symbol He?","ja":"元素記号がHeの元素は？","zh-CN":"元素符号为He的元素是什么？"}'::jsonb),
  ('hard','원소 기호 Ne에 해당하는 원소는?','NEON','{"en":"Which element has the symbol Ne?","ja":"元素記号がNeの元素は？","zh-CN":"元素符号为Ne的元素是什么？"}'::jsonb),
  ('hard','원소 기호 Na에 해당하는 원소는?','SODIUM','{"en":"Which element has the symbol Na?","ja":"元素記号がNaの元素は？","zh-CN":"元素符号为Na的元素是什么？"}'::jsonb),
  ('hard','원소 기호 Zn에 해당하는 원소는?','ZINC','{"en":"Which element has the symbol Zn?","ja":"元素記号がZnの元素は？","zh-CN":"元素符号为Zn的元素是什么？"}'::jsonb),
  ('hard','변이 세 개인 다각형은?','TRIANGLE','{"en":"Which polygon has three sides?","ja":"辺が3本の多角形は？","zh-CN":"有三条边的多边形是什么？"}'::jsonb),
  ('hard','네 변의 길이가 같고 네 각이 모두 직각인 도형은?','SQUARE','{"en":"Which quadrilateral has equal sides and four right angles?","ja":"4辺が等しく、4つの角がすべて直角の図形は？","zh-CN":"四边等长且四个角都是直角的图形是什么？"}'::jsonb),
  ('hard','평면에서 한 점과 거리가 같은 점들이 이루는 곡선은?','CIRCLE','{"en":"What curve in a plane is always the same distance from its center?","ja":"平面上で中心から等距離にある点が描く曲線は？","zh-CN":"平面上与中心距离相等的点形成什么曲线？"}'::jsonb),
  ('hard','정사각형 여섯 개로 둘러싸인 입체는?','CUBE','{"en":"Which solid has six square faces?","ja":"正方形の面が6つある立体は？","zh-CN":"由六个正方形围成的立体是什么？"}'::jsonb),
  ('hard','벌집의 한 칸처럼 변이 여섯 개인 다각형은?','HEXAGON','{"en":"Which six-sided polygon appears in a honeycomb?","ja":"ハチの巣のように辺が6本ある多角形は？","zh-CN":"蜂巢中常见的有六条边的多边形是什么？"}'::jsonb),
  ('hard','변이 여덟 개인 다각형은?','OCTAGON','{"en":"Which polygon has eight sides?","ja":"辺が8本の多角形は？","zh-CN":"有八条边的多边形是什么？"}'::jsonb),
  ('hard','원의 중심에서 원 위의 한 점까지의 거리는?','RADIUS','{"en":"What is the distance from the center of a circle to its edge?","ja":"円の中心から円周までの距離は？","zh-CN":"从圆心到圆周的距离叫什么？"}'::jsonb),
  ('hard','어떤 수에 더해도 그 수가 그대로인 숫자는?','ZERO','{"en":"Which number leaves any number unchanged when added to it?","ja":"どんな数に足しても元の数が変わらない数は？","zh-CN":"加上哪个数后原来的数不变？"}'::jsonb),
  ('hard','1보다 크고 약수가 1과 자신뿐인 자연수는 어떤 수일까?','PRIME','{"en":"What kind of number has exactly two positive divisors?","ja":"正の約数がちょうど2つある自然数は？","zh-CN":"只有两个正因数的自然数叫什么？"}'::jsonb),
  ('hard','달걀 12개를 한 묶음으로 세는 영어 단위는?','DOZEN','{"en":"What word means a group of twelve eggs?","ja":"卵12個をひとまとめに数える単位は？","zh-CN":"表示十二个鸡蛋为一组的英语单位是什么？"}'::jsonb),
  ('hard','태양계 중심에 있는 별은?','SUN','{"en":"Which star lies at the center of our solar system?","ja":"太陽系の中心にある恒星は？","zh-CN":"太阳系中心的恒星是什么？"}'::jsonb),
  ('hard','태양과 가장 가까운 행성은?','MERCURY','{"en":"Which planet is closest to the Sun?","ja":"太陽に最も近い惑星は？","zh-CN":"离太阳最近的行星是哪颗？"}'::jsonb),
  ('hard','태양에서 두 번째로 가까운 행성은?','VENUS','{"en":"Which planet is second from the Sun?","ja":"太陽から2番目の惑星は？","zh-CN":"从太阳向外数第二颗行星是哪颗？"}'::jsonb),
  ('hard','태양에서 세 번째 행성은?','EARTH','{"en":"Which planet is third from the Sun?","ja":"太陽から3番目の惑星は？","zh-CN":"从太阳向外数第三颗行星是哪颗？"}'::jsonb),
  ('hard','태양계에서 가장 큰 행성은?','JUPITER','{"en":"What is the largest planet in our solar system?","ja":"太陽系で最も大きな惑星は？","zh-CN":"太阳系中最大的行星是哪颗？"}'::jsonb),
  ('hard','거대한 고리로 유명한 태양계의 여섯 번째 행성은?','SATURN','{"en":"Which sixth planet is famous for its large rings?","ja":"大きな環で知られる太陽系の第6惑星は？","zh-CN":"以巨大光环闻名的太阳系第六颗行星是哪颗？"}'::jsonb),
  ('hard','태양 가까이에서 가스와 먼지 꼬리가 생기는 얼음 천체는?','COMET','{"en":"Which icy object grows a tail of gas and dust near the Sun?","ja":"太陽に近づくとガスやちりの尾が伸びる氷の天体は？","zh-CN":"靠近太阳时会拖出气体和尘埃尾巴的冰质天体是什么？"}'::jsonb),
  ('hard','목이 길고 키가 가장 큰 육상 동물은?','GIRAFFE','{"en":"Which long-necked animal is the tallest on land?","ja":"首が長く、陸上で最も背が高い動物は？","zh-CN":"脖子很长、身高最高的陆生动物是什么？"}'::jsonb),
  ('hard','코로 물을 빨아들여 입에 넣는 가장 큰 육상 동물은?','ELEPHANT','{"en":"Which largest land animal drinks using its trunk?","ja":"長い鼻で水を口に運ぶ最大の陸上動物は？","zh-CN":"用长鼻子吸水送进嘴里的最大陆生动物是什么？"}'::jsonb),
  ('hard','중국에서 대나무를 주로 먹는 흑백 곰은?','PANDA','{"en":"Which black-and-white bear from China mainly eats bamboo?","ja":"中国にすみ、主に竹を食べる白黒のクマは？","zh-CN":"中国哪种黑白相间的熊主要吃竹子？"}'::jsonb),
  ('hard','호주에서 유칼립투스 잎을 먹고 나무에 사는 유대류는?','KOALA','{"en":"Which Australian marsupial lives in trees and eats eucalyptus leaves?","ja":"ユーカリの葉を食べて木の上で暮らすオーストラリアの有袋類は？","zh-CN":"澳大利亚哪种树栖有袋动物以桉树叶为食？"}'::jsonb),
  ('hard','남극의 황제와 아델리는 어떤 날지 못하는 바닷새의 종류일까?','PENGUIN','{"en":"Emperor and Adélie are species of which flightless seabird?","ja":"コウテイやアデリーは何という飛べない海鳥の仲間？","zh-CN":"哪种不会飞的海鸟身披黑白羽毛，在南极冰面上摇摆行走？"}'::jsonb),
  ('hard','아프리카에 사는 세계에서 가장 큰 새는?','OSTRICH','{"en":"Which African bird is the largest living bird?","ja":"アフリカにすむ世界最大の鳥は？","zh-CN":"非洲哪种鸟是现存最大的鸟？"}'::jsonb),
  ('hard','포유류 중 스스로 날갯짓해 하늘을 나는 동물은?','BAT','{"en":"Which mammal can fly by flapping its wings?","ja":"自力で羽ばたいて飛べる哺乳類は？","zh-CN":"哪种哺乳动物能主动振翅飞行？"}'::jsonb),
  ('hard','등의 혹에 지방을 저장하는 사막 동물은?','CAMEL','{"en":"Which desert animal stores fat in humps on its back?","ja":"背中のこぶに脂肪を蓄える砂漠の動物は？","zh-CN":"哪种沙漠动物把脂肪储存在背上的驼峰里？"}'::jsonb),
  ('hard','팔이 여덟 개이고 먹물을 뿜는 바다 연체동물은?','OCTOPUS','{"en":"Which sea mollusk has eight arms and can squirt ink?","ja":"腕が8本あり、墨を吐く海の軟体動物は？","zh-CN":"哪种海洋软体动物有八条腕且会喷墨？"}'::jsonb),
  ('hard','육상에서 단거리 달리기가 가장 빠른 동물은?','CHEETAH','{"en":"Which land animal is the fastest sprinter?","ja":"陸上で短距離を最も速く走る動物は？","zh-CN":"陆地上短跑速度最快的动物是什么？"}'::jsonb),
  ('hard','무리를 프라이드라고 부르며 수컷의 갈기가 유명한 동물은?','LION','{"en":"Which big cat lives in a pride and is known for the male’s mane?","ja":"プライドという群れを作り、雄のたてがみが有名な動物は？","zh-CN":"哪种大型猫科动物群居，雄性以鬃毛闻名？"}'::jsonb),
  ('hard','앞니로 나무를 잘라 강에 댐을 짓는 설치류는?','BEAVER','{"en":"Which rodent cuts down trees to build dams?","ja":"前歯で木を切って川にダムを造るげっ歯類は？","zh-CN":"哪种啮齿动物会用门牙咬断树木筑坝？"}'::jsonb),
  ('hard','나선형 껍데기를 지고 기어 다니는 육지 연체동물은?','SNAIL','{"en":"Which land mollusk crawls with a spiral shell on its back?","ja":"渦巻きの殻を背負ってはう陸の軟体動物は？","zh-CN":"哪种陆生软体动物背着螺旋形的壳爬行？"}'::jsonb),
  ('hard','보름달을 향해 울부짖는 모습으로 자주 그려지는 야생 갯과 동물은?','WOLF','{"en":"Which wild canine is often pictured howling at a full moon?","ja":"満月に向かって遠ぼえする姿でよく描かれる野生のイヌ科動物は？","zh-CN":"哪种野生犬科动物常被描绘成对着满月嚎叫？"}'::jsonb),
  ('hard','백상아리와 귀상어가 속하는 물고기 무리는?','SHARK','{"en":"Great whites and hammerheads are types of what fish?","ja":"ホホジロザメやシュモクザメは何の仲間？","zh-CN":"哪类软骨鱼有多排不断替换的牙齿，常见种类包括大白和锤头？"}'::jsonb),
  ('hard','말리면 건포도가 되는 과일은?','GRAPE','{"en":"Which fruit becomes a raisin when dried?","ja":"乾燥させるとレーズンになる果物は？","zh-CN":"哪种水果晒干后成为葡萄干？"}'::jsonb),
  ('hard','뉴턴의 중력 일화에 등장하는 과일은?','APPLE','{"en":"Which fruit features in the story of Newton and gravity?","ja":"ニュートンの重力の逸話に出てくる果物は？","zh-CN":"牛顿发现引力的故事中出现的水果是什么？"}'::jsonb),
  ('hard','레모네이드에 즙을 짜 넣는 노란 감귤류 과일은?','LEMON','{"en":"Which yellow citrus fruit gives lemonade its name?","ja":"レモネードに果汁を使う黄色い柑橘類は？","zh-CN":"哪种黄色柑橘类水果味道很酸，常切片泡水？"}'::jsonb),
  ('hard','껍질을 벗겨 먹는 길고 굽은 노란 열대 과일은?','BANANA','{"en":"Which long, curved tropical fruit has a yellow peel?","ja":"皮をむいて食べる細長く曲がった黄色い南国の果物は？","zh-CN":"哪种热带水果弯弯长长，果皮呈黄色？"}'::jsonb),
  ('hard','토끼가 즐겨 먹는 모습으로 자주 그려지는 주황색 뿌리채소는?','CARROT','{"en":"Which orange root vegetable is often shown in a rabbit’s mouth?","ja":"ウサギがくわえる姿でおなじみのオレンジ色の根菜は？","zh-CN":"兔子常叼着的橙色根菜是什么？"}'::jsonb),
  ('hard','프렌치프라이의 주재료인 덩이줄기는?','POTATO','{"en":"Which tuber is used to make traditional French fries?","ja":"フライドポテトの主な材料となるいもは？","zh-CN":"传统炸薯条主要用哪种块茎制成？"}'::jsonb),
  ('hard','크림을 휘저어 만드는 노란색 유제품은?','BUTTER','{"en":"Which yellow dairy product is made by churning cream?","ja":"クリームをかき混ぜて作る黄色い乳製品は？","zh-CN":"搅打奶油制成的黄色乳制品是什么？"}'::jsonb),
  ('hard','두유를 응고시켜 만든 하얀 식품의 영어 네 글자 이름은?','TOFU','{"en":"What four-letter food is made by curdling soy milk?","ja":"豆乳を固めた白い食品を英字4文字で言うと？","zh-CN":"凝固豆浆制成的白色食品用哪四个英文字母表示？"}'::jsonb),
  ('hard','초밥용 식초로 간한 밥에 생선 등을 곁들이는 일본 요리는?','SUSHI','{"en":"Which Japanese dish combines vinegared rice with toppings such as fish?","ja":"酢飯に魚などを合わせる日本料理は？","zh-CN":"用醋饭配鱼等食材的日本料理是什么？"}'::jsonb),
  ('hard','나폴리에서 유래한 마르게리타는 어떤 이탈리아 요리일까?','PIZZA','{"en":"Margherita is a Neapolitan variety of which Italian dish?","ja":"ナポリ生まれのマルゲリータは何というイタリア料理の一種？","zh-CN":"起源于那不勒斯的玛格丽特是哪种意大利美食？"}'::jsonb),
  ('hard','60초와 같은 시간 단위는?','MINUTE','{"en":"Which unit of time equals 60 seconds?","ja":"60秒に相当する時間の単位は？","zh-CN":"60秒等于一个什么时间单位？"}'::jsonb),
  ('hard','60분과 같은 시간 단위는?','HOUR','{"en":"Which unit of time equals 60 minutes?","ja":"60分に相当する時間の単位は？","zh-CN":"60分钟等于一个什么时间单位？"}'::jsonb),
  ('hard','7일을 한 묶음으로 하는 시간 단위는?','WEEK','{"en":"What unit of time lasts seven days?","ja":"7日間をまとめた時間の単位は？","zh-CN":"七天组成的时间单位是什么？"}'::jsonb),
  ('hard','지구가 태양을 한 바퀴 도는 데 걸리는 시간 단위는?','YEAR','{"en":"What unit of time is one trip around the Sun for Earth?","ja":"地球が太陽を一周する時間の単位は？","zh-CN":"地球绕太阳一周的时间单位是什么？"}'::jsonb),
  ('hard','윤년에 29일까지 있는 달은?','FEBRUARY','{"en":"Which month has 29 days in a leap year?","ja":"うるう年に29日まである月は？","zh-CN":"闰年里有29天的是几月？"}'::jsonb),
  ('hard','양력에서 한 해의 첫 달은?','JANUARY','{"en":"What is the first month of the Gregorian calendar?","ja":"グレゴリオ暦で年の最初の月は？","zh-CN":"公历一年的第一个月是几月？"}'::jsonb),
  ('hard','양력에서 한 해의 일곱 번째 달은?','JULY','{"en":"What is the seventh month of the year?","ja":"1年の7番目の月は？","zh-CN":"一年中的第七个月是几月？"}'::jsonb),
  ('hard','목요일과 토요일 사이의 요일은?','FRIDAY','{"en":"Which day falls between Thursday and Saturday?","ja":"木曜日と土曜日の間の曜日は？","zh-CN":"星期四和星期六之间是星期几？"}'::jsonb),
  ('hard','낮 12시를 뜻하는 영어 네 글자 단어는?','NOON','{"en":"What four-letter word means twelve o’clock in the daytime?","ja":"昼の12時を表す英字4文字の単語は？","zh-CN":"表示中午十二点的四个字母的英文单词是什么？"}'::jsonb),
  ('hard','북반구에서 가을 다음에 오는 계절은?','WINTER','{"en":"Which season follows autumn in the Northern Hemisphere?","ja":"北半球で秋の次に来る季節は？","zh-CN":"北半球秋天之后是什么季节？"}'::jsonb),
  ('hard','오케스트라에서 비올라보다 작고 음역이 높은 네 줄 찰현악기는?','VIOLIN','{"en":"Which four-string orchestral instrument is smaller and higher than a viola?","ja":"オーケストラでビオラより小さく音域が高い4弦の擦弦楽器は？","zh-CN":"管弦乐团中比中提琴小、音域更高的四弦弓弦乐器是什么？"}'::jsonb),
  ('hard','보통 줄이 여섯 개이며 어쿠스틱과 일렉트릭으로 나뉘는 악기는?','GUITAR','{"en":"Which instrument usually has six strings and comes in acoustic and electric versions?","ja":"通常6弦で、アコースティックとエレキがある楽器は？","zh-CN":"通常有六根弦，分为原声和电声的乐器是什么？"}'::jsonb),
  ('hard','오케스트라에서 옆으로 들고 취구에 바람을 불어 넣는 목관악기는?','FLUTE','{"en":"Which orchestral woodwind is held sideways and played by blowing across a hole?","ja":"オーケストラで横に構えて歌口に息を吹き込む木管楽器は？","zh-CN":"管弦乐团中横持并向吹孔吹气的木管乐器是什么？"}'::jsonb),
  ('hard','보통 밸브가 세 개이며 팡파르에 자주 쓰는 고음 금관악기는?','TRUMPET','{"en":"Which high brass instrument usually has three valves and plays fanfares?","ja":"通常3つのバルブがあり、ファンファーレで活躍する高音の金管楽器は？","zh-CN":"通常有三个阀键、常吹奏号角曲的高音铜管乐器是什么？"}'::jsonb),
  ('hard','윔블던에서 라켓으로 노란 공을 주고받는 스포츠는?','TENNIS','{"en":"Which racket sport is played at Wimbledon?","ja":"ウィンブルドンで行われるラケット競技は？","zh-CN":"温布尔登锦标赛是哪项球拍运动的赛事？"}'::jsonb),
  ('hard','클럽으로 공을 쳐서 적은 타수로 홀에 넣는 스포츠는?','GOLF','{"en":"In which sport do players use clubs to reach holes in as few strokes as possible?","ja":"クラブで球を打ち、少ない打数でホールに入れる競技は？","zh-CN":"哪项运动用球杆以尽可能少的杆数把球打进洞？"}'::jsonb),
  ('hard','투수가 던지고 타자가 치며 네 개의 베이스를 도는 미국 메이저리그 스포츠는?','BASEBALL','{"en":"Which sport has pitchers, batters and a league called MLB?","ja":"投手と打者が対戦し、米国にMLBがある競技は？","zh-CN":"哪项运动有投手和击球手，美国职业联赛简称MLB？"}'::jsonb),
  ('hard','킹을 체크메이트하면 이기는 보드게임은?','CHESS','{"en":"In which board game do you win by checkmating the king?","ja":"キングをチェックメイトすると勝つボードゲームは？","zh-CN":"将死对方国王就能获胜的棋类游戏是什么？"}'::jsonb),
  ('hard','체스에서 L자 모양으로 움직이는 말은?','KNIGHT','{"en":"Which chess piece moves in an L shape?","ja":"チェスでL字に動く駒は？","zh-CN":"国际象棋中走L形的棋子是什么？"}'::jsonb),
  ('hard','체스에서 대각선으로만 여러 칸 이동할 수 있는 말은?','BISHOP','{"en":"Which chess piece moves only diagonally over any unobstructed distance?","ja":"チェスで斜め方向にだけ何マスでも進める駒は？","zh-CN":"国际象棋中只能沿斜线走任意格的棋子是什么？"}'::jsonb),
  ('hard','비가 갠 뒤 하늘에 여러 색의 활 모양으로 보이는 현상은?','RAINBOW','{"en":"What colorful arc can appear in the sky after rain?","ja":"雨上がりに空に見える色とりどりの弧は？","zh-CN":"雨后天空中可能出现的彩色圆弧是什么？"}'::jsonb),
  ('hard','번개가 칠 때 들리는 큰 소리는?','THUNDER','{"en":"What is the rumbling sound that accompanies lightning?","ja":"稲妻に伴って聞こえる大きな音は？","zh-CN":"闪电时伴随的隆隆声叫什么？"}'::jsonb),
  ('hard','마그마가 지표면에 흘러나오면 무엇이라 부를까?','LAVA','{"en":"What is magma called once it reaches the surface?","ja":"マグマが地表に出ると何と呼ばれる？","zh-CN":"岩浆流出地表后叫什么？"}'::jsonb),
  ('hard','물이 얼어 고체가 된 것은?','ICE','{"en":"What is the solid form of water called?","ja":"水が凍って固体になったものは？","zh-CN":"水冻结后形成的固体是什么？"}'::jsonb),
  ('hard','맑은 아침 풀잎에 수증기가 응결해 맺힌 물방울은?','DEW','{"en":"What do we call droplets that condense on grass overnight?","ja":"朝、草の葉に水蒸気が凝結してできる水滴は？","zh-CN":"清晨水汽凝结在草叶上的小水珠叫什么？"}'::jsonb),
  ('hard','사방이 물로 둘러싸인 대륙보다 작은 땅은?','ISLAND','{"en":"What is a landmass smaller than a continent and surrounded by water?","ja":"四方を水に囲まれた大陸より小さな陸地は？","zh-CN":"四面环水且比大陆小的陆地是什么？"}'::jsonb),
  ('hard','아프리카 북부에 있는 세계 최대의 뜨거운 사막은?','SAHARA','{"en":"Which desert in North Africa is the largest hot desert on Earth?","ja":"北アフリカにある世界最大の高温砂漠は？","zh-CN":"北非哪片沙漠是世界最大的热沙漠？"}'::jsonb),
  ('hard','아시아와 아메리카 사이에 있는 세계 최대의 대양은?','PACIFIC','{"en":"Which ocean lies between Asia and the Americas and is the largest?","ja":"アジアと南北アメリカの間にある世界最大の海洋は？","zh-CN":"亚洲与美洲之间世界最大的大洋是哪个？"}'::jsonb),
  ('hard','이집트 카이로를 지나 지중해로 흘러드는 강은?','NILE','{"en":"Which river flows through Cairo into the Mediterranean?","ja":"カイロを通って地中海に注ぐ川は？","zh-CN":"流经开罗并注入地中海的河流是哪条？"}'::jsonb),
  ('hard','해발 고도가 세계에서 가장 높은 산은?','EVEREST','{"en":"Which mountain has the highest summit above sea level?","ja":"海抜で世界最高峰の山は？","zh-CN":"世界上海拔最高的山峰是哪座？"}'::jsonb),
  ('hard','국제 조난 신호 SOS를 점과 선으로 나타내는 부호에 붙은 발명가의 성은?','MORSE','{"en":"Whose surname gives its name to the dot-and-dash code used for SOS?","ja":"SOSを短点と長点で表す符号に名を残した発明家の姓は？","zh-CN":"用点划表示SOS的电码以哪位发明家的姓氏命名？"}'::jsonb),
  ('hard','점 세 개, 선 세 개, 점 세 개로 된 국제 조난 신호는?','SOS','{"en":"Which distress signal consists of three dots, three dashes and three dots?","ja":"短点3つ、長点3つ、短点3つで表す遭難信号は？","zh-CN":"三个点、三个划、三个点组成的国际求救信号是什么？"}'::jsonb),
  ('hard','주파수를 나타내는 단위 Hz의 영어 명칭은?','HERTZ','{"en":"Which unit of frequency is abbreviated Hz?","ja":"周波数の単位Hzを英語で書くと？","zh-CN":"频率单位Hz的英文全称是什么？"}'::jsonb),
  ('hard','전압의 단위 V의 영어 명칭은?','VOLT','{"en":"Which unit of voltage is abbreviated V?","ja":"電圧の単位Vを英語で書くと？","zh-CN":"电压单位V的英文全称是什么？"}'::jsonb),
  ('hard','전력의 단위 W의 영어 명칭은?','WATT','{"en":"Which unit of power is abbreviated W?","ja":"電力の単位Wを英語で書くと？","zh-CN":"功率单位W的英文全称是什么？"}'::jsonb),
  ('hard','전류의 단위 A의 영어 정식 명칭은?','AMPERE','{"en":"What is the full name of the unit of electric current abbreviated A?","ja":"電流の単位Aの正式な英語名は？","zh-CN":"电流单位A的英文全称是什么？"}'::jsonb),
  ('hard','전기 저항의 단위 Ω의 영어 명칭은?','OHM','{"en":"Which unit of electrical resistance uses the symbol Ω?","ja":"電気抵抗の単位Ωを英語で書くと？","zh-CN":"电阻单位Ω的英文全称是什么？"}'::jsonb),
  ('hard','자침으로 북쪽을 찾아 방향을 알려 주는 도구는?','COMPASS','{"en":"Which instrument uses a magnetic needle to indicate north?","ja":"磁針で北を示し、方角を知る道具は？","zh-CN":"用磁针指示北方的工具是什么？"}'::jsonb),
  ('hard','산에서 외친 소리가 반사되어 다시 들리는 현상은?','ECHO','{"en":"What do you hear when your shout bounces back from a cliff?","ja":"山で叫んだ声が反射して再び聞こえる現象は？","zh-CN":"喊声从山崖反射回来形成的声音叫什么？"}'::jsonb),
  ('hard','빛을 반사해 내 얼굴을 비춰 주는 일상용품은?','MIRROR','{"en":"Which everyday object reflects light so you can see your own face?","ja":"光を反射して自分の顔を映す日用品は？","zh-CN":"反射光线让你看到自己面容的日用品是什么？"}'::jsonb);

-- Keep the public rate limit and participant checks in the existing RPC chain.
alter function duel.morse_duel(text,text,uuid,int,text,int) rename to score_duel;
create function duel.morse_duel(
  action text, val text default '', room uuid default null, turn int default null,
  difficulty text default 'easy', letter_index int default null
) returns jsonb language plpgsql security definer set search_path = pg_catalog, duel as $$
declare
  state jsonb := duel.score_duel(action,val,room,turn,difficulty,letter_index);
  localized jsonb;
begin
  if state->>'difficulty'='hard' and state->>'question' is not null then
    select q.translations into localized from questions q
      where q.difficulty='hard' and q.prompt=state->>'question';
    if localized is not null then
      return state || jsonb_build_object('localized',localized);
    end if;
  end if;
  return state;
end $$;
revoke all on function duel.morse_duel(text,text,uuid,int,text,int) from public, anon, authenticated;
commit;
