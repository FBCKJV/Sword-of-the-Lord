// Made by build-verses.cjs from the KJV Bible app. KJV text, public domain.
const LISTS = [
 {
  "name": "Romans Road", "pack": 1,
  "verses": [
   ["Romans 3:23", "For all have sinned, and come short of the glory of God;"],
   ["Romans 6:23", "For the wages of sin is death; but the gift of God is eternal life through Jesus Christ our Lord."],
   ["Romans 5:8", "But God commendeth his love toward us, in that, while we were yet sinners, Christ died for us."],
   ["Romans 10:9", "That if thou shalt confess with thy mouth the Lord Jesus, and shalt believe in thine heart that God hath raised him from the dead, thou shalt be saved."],
   ["Romans 10:13", "For whosoever shall call upon the name of the Lord shall be saved."],
   ["Romans 8:1", "There is therefore now no condemnation to them which are in Christ Jesus, who walk not after the flesh, but after the Spirit."]
  ]
 },
 {
  "name": "Salvation", "pack": 1,
  "verses": [
   ["John 3:16", "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life."],
   ["Acts 16:31", "And they said, Believe on the Lord Jesus Christ, and thou shalt be saved, and thy house."],
   ["Ephesians 2:8", "For by grace are ye saved through faith; and that not of yourselves: it is the gift of God:"],
   ["Ephesians 2:9", "Not of works, lest any man should boast."],
   ["John 14:6", "Jesus saith unto him, I am the way, the truth, and the life: no man cometh unto the Father, but by me."],
   ["Titus 3:5", "Not by works of righteousness which we have done, but according to his mercy he saved us, by the washing of regeneration, and renewing of the Holy Ghost;"]
  ]
 },
 {
  "name": "Christian Life", "pack": 1,
  "verses": [
   ["Philippians 4:13", "I can do all things through Christ which strengtheneth me."],
   ["Proverbs 3:5", "Trust in the LORD with all thine heart; and lean not unto thine own understanding."],
   ["Proverbs 3:6", "In all thy ways acknowledge him, and he shall direct thy paths."],
   ["Isaiah 40:31", "But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint."],
   ["Romans 8:28", "And we know that all things work together for good to them that love God, to them who are the called according to his purpose."],
   ["Matthew 11:28", "Come unto me, all ye that labour and are heavy laden, and I will give you rest."],
   ["Philippians 4:6", "Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God."],
   ["Philippians 4:7", "And the peace of God, which passeth all understanding, shall keep your hearts and minds through Christ Jesus."],
   ["1 Peter 5:7", "Casting all your care upon him; for he careth for you."],
   ["2 Timothy 1:7", "For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind."]
  ]
 },
 {
  "name": "Scripture & Prayer", "pack": 1,
  "verses": [
   ["Psalm 119:105", "Thy word is a lamp unto my feet, and a light unto my path."],
   ["Psalm 119:11", "Thy word have I hid in mine heart, that I might not sin against thee."],
   ["2 Timothy 3:16", "All scripture is given by inspiration of God, and is profitable for doctrine, for reproof, for correction, for instruction in righteousness:"],
   ["1 Thessalonians 5:17", "Pray without ceasing."],
   ["Matthew 7:7", "Ask, and it shall be given you; seek, and ye shall find; knock, and it shall be opened unto you:"],
   ["Matthew 6:33", "But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you."]
  ]
 },
 {
  "name": "The Great Commission", "pack": 1,
  "verses": [
   ["Matthew 28:19", "Go ye therefore, and teach all nations, baptizing them in the name of the Father, and of the Son, and of the Holy Ghost:"],
   ["Matthew 28:20", "Teaching them to observe all things whatsoever I have commanded you: and, lo, I am with you alway, even unto the end of the world. Amen."],
   ["Mark 16:15", "And he said unto them, Go ye into all the world, and preach the gospel to every creature."],
   ["Acts 1:8", "But ye shall receive power, after that the Holy Ghost is come upon you: and ye shall be witnesses unto me both in Jerusalem, and in all Judaea, and in Samaria, and unto the uttermost part of the earth."],
   ["Proverbs 11:30", "The fruit of the righteous is a tree of life; and he that winneth souls is wise."]
  ]
 },
 {
  "name": "Beatitudes", "pack": 2,
  "verses": [
   ["Matthew 5:3", "Blessed are the poor in spirit: for theirs is the kingdom of heaven."],
   ["Matthew 5:4", "Blessed are they that mourn: for they shall be comforted."],
   ["Matthew 5:5", "Blessed are the meek: for they shall inherit the earth."],
   ["Matthew 5:6", "Blessed are they which do hunger and thirst after righteousness: for they shall be filled."],
   ["Matthew 5:8", "Blessed are the pure in heart: for they shall see God."],
   ["Matthew 5:9", "Blessed are the peacemakers: for they shall be called the children of God."]
  ]
 },
 {
  "name": "Psalms", "pack": 2,
  "verses": [
   ["Psalm 1:1-2", "Blessed is the man that walketh not in the counsel of the ungodly, nor standeth in the way of sinners, nor sitteth in the seat of the scornful. But his delight is in the law of the LORD; and in his law doth he meditate day and night."],
   ["Psalm 23:4", "Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me."],
   ["Psalm 27:4", "One thing have I desired of the LORD, that will I seek after; that I may dwell in the house of the LORD all the days of my life, to behold the beauty of the LORD, and to enquire in his temple."],
   ["Psalm 34:8", "O taste and see that the LORD is good: blessed is the man that trusteth in him."],
   ["Psalm 46:10", "Be still, and know that I am God: I will be exalted among the heathen, I will be exalted in the earth."],
   ["Psalm 51:10", "Create in me a clean heart, O God; and renew a right spirit within me."],
   ["Psalm 91:1", "He that dwelleth in the secret place of the most High shall abide under the shadow of the Almighty."],
   ["Psalm 121:1-2", "I will lift up mine eyes unto the hills, from whence cometh my help. My help cometh from the LORD, which made heaven and earth."]
  ]
 },
 {
  "name": "Proverbs", "pack": 2,
  "verses": [
   ["Proverbs 1:7", "The fear of the LORD is the beginning of knowledge: but fools despise wisdom and instruction."],
   ["Proverbs 15:1", "A soft answer turneth away wrath: but grievous words stir up anger."],
   ["Proverbs 4:23", "Keep thy heart with all diligence; for out of it are the issues of life."],
   ["Proverbs 16:3", "Commit thy works unto the LORD, and thy thoughts shall be established."],
   ["Proverbs 22:6", "Train up a child in the way he should go: and when he is old, he will not depart from it."],
   ["Proverbs 31:30", "Favour is deceitful, and beauty is vain: but a woman that feareth the LORD, she shall be praised."]
  ]
 },
 {
  "name": "Ecclesiastes", "pack": 2,
  "verses": [
   ["Ecclesiastes 3:1", "To every thing there is a season, and a time to every purpose under the heaven:"],
   ["Ecclesiastes 12:1", "Remember now thy Creator in the days of thy youth, while the evil days come not, nor the years draw nigh, when thou shalt say, I have no pleasure in them;"],
   ["Ecclesiastes 12:13", "Let us hear the conclusion of the whole matter: Fear God, and keep his commandments: for this is the whole duty of man."]
  ]
 },
 {
  "name": "Song of Solomon", "pack": 2,
  "verses": [
   ["Song of Solomon 2:4", "He brought me to the banqueting house, and his banner over me was love."],
   ["Song of Solomon 8:7", "Many waters cannot quench love, neither can the floods drown it: if a man would give all the substance of his house for love, it would utterly be contemned."]
  ]
 },
 {
  "name": "Isaiah", "pack": 3,
  "verses": [
   ["Isaiah 41:10", "Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness."],
   ["Isaiah 53:5", "But he was wounded for our transgressions, he was bruised for our iniquities: the chastisement of our peace was upon him; and with his stripes we are healed."],
   ["Isaiah 53:6", "All we like sheep have gone astray; we have turned every one to his own way; and the LORD hath laid on him the iniquity of us all."],
   ["Isaiah 26:3", "Thou wilt keep him in perfect peace, whose mind is stayed on thee: because he trusteth in thee."],
   ["Isaiah 55:11", "So shall my word be that goeth forth out of my mouth: it shall not return unto me void, but it shall accomplish that which I please, and it shall prosper in the thing whereto I sent it."],
   ["Isaiah 9:6", "For unto us a child is born, unto us a son is given: and the government shall be upon his shoulder: and his name shall be called Wonderful, Counsellor, The mighty God, The everlasting Father, The Prince of Peace."]
  ]
 },
 {
  "name": "Jeremiah & Lamentations", "pack": 3,
  "verses": [
   ["Jeremiah 29:11", "For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end."],
   ["Jeremiah 33:3", "Call unto me, and I will answer thee, and shew thee great and mighty things, which thou knowest not."],
   ["Jeremiah 1:5", "Before I formed thee in the belly I knew thee; and before thou camest forth out of the womb I sanctified thee, and I ordained thee a prophet unto the nations."],
   ["Lamentations 3:22-23", "It is of the LORD’s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness."]
  ]
 },
 {
  "name": "Daniel & Courage", "pack": 3,
  "verses": [
   ["Daniel 3:17-18", "If it be so, our God whom we serve is able to deliver us from the burning fiery furnace, and he will deliver us out of thine hand, O king. But if not, be it known unto thee, O king, that we will not serve thy gods, nor worship the golden image which thou hast set up."],
   ["Micah 6:8", "He hath shewed thee, O man, what is good; and what doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?"],
   ["Habakkuk 2:4", "Behold, his soul which is lifted up is not upright in him: but the just shall live by his faith."]
  ]
 },
 {
  "name": "The Minor Prophets", "pack": 3,
  "verses": [
   ["Joel 2:28", "And it shall come to pass afterward, that I will pour out my spirit upon all flesh; and your sons and your daughters shall prophesy, your old men shall dream dreams, your young men shall see visions:"],
   ["Zephaniah 3:17", "The LORD thy God in the midst of thee is mighty; he will save, he will rejoice over thee with joy; he will rest in his love, he will joy over thee with singing."],
   ["Nahum 1:7", "The LORD is good, a strong hold in the day of trouble; and he knoweth them that trust in him."],
   ["Zechariah 4:6", "Then he answered and spake unto me, saying, This is the word of the LORD unto Zerubbabel, saying, Not by might, nor by power, but by my spirit, saith the LORD of hosts."],
   ["Malachi 3:10", "Bring ye all the tithes into the storehouse, that there may be meat in mine house, and prove me now herewith, saith the LORD of hosts, if I will not open you the windows of heaven, and pour you out a blessing, that there shall not be room enough to receive it."]
  ]
 },
 {
  "name": "Praise & Thanksgiving", "pack": 4,
  "verses": [
   ["Psalm 100:1-2", "Make a joyful noise unto the LORD, all ye lands. Serve the LORD with gladness: come before his presence with singing."],
   ["Psalm 103:1-2", "Bless the LORD, O my soul: and all that is within me, bless his holy name. Bless the LORD, O my soul, and forget not all his benefits:"],
   ["Psalm 95:1", "O come, let us sing unto the LORD: let us make a joyful noise to the rock of our salvation."],
   ["Psalm 34:1", "I will bless the LORD at all times: his praise shall continually be in my mouth."],
   ["Psalm 150:6", "Let every thing that hath breath praise the LORD. Praise ye the LORD."]
  ]
 },
 {
  "name": "Trust & Refuge", "pack": 4,
  "verses": [
   ["Psalm 46:1", "God is our refuge and strength, a very present help in trouble."],
   ["Psalm 62:1-2", "Truly my soul waiteth upon God: from him cometh my salvation. He only is my rock and my salvation; he is my defence; I shall not be greatly moved."],
   ["Psalm 27:1", "The LORD is my light and my salvation; whom shall I fear? the LORD is the strength of my life; of whom shall I be afraid?"],
   ["Psalm 91:2", "I will say of the LORD, He is my refuge and my fortress: my God; in him will I trust."],
   ["Psalm 118:24", "This is the day which the LORD hath made; we will rejoice and be glad in it."]
  ]
 },
 {
  "name": "Comfort & Healing", "pack": 4,
  "verses": [
   ["Psalm 30:5", "For his anger endureth but a moment; in his favour is life: weeping may endure for a night, but joy cometh in the morning."],
   ["Psalm 34:18", "The LORD is nigh unto them that are of a broken heart; and saveth such as be of a contrite spirit."],
   ["Psalm 42:11", "Why art thou cast down, O my soul? and why art thou disquieted within me? hope thou in God: for I shall yet praise him, who is the health of my countenance, and my God."],
   ["Psalm 147:3", "He healeth the broken in heart, and bindeth up their wounds."],
   ["Psalm 73:26", "My flesh and my heart faileth: but God is the strength of my heart, and my portion for ever."]
  ]
 },
 {
  "name": "The Word & the Heart", "pack": 4,
  "verses": [
   ["Psalm 19:1", "The heavens declare the glory of God; and the firmament sheweth his handywork."],
   ["Psalm 19:14", "Let the words of my mouth, and the meditation of my heart, be acceptable in thy sight, O LORD, my strength, and my redeemer."],
   ["Psalm 37:4", "Delight thyself also in the LORD; and he shall give thee the desires of thine heart."],
   ["Psalm 139:14", "I will praise thee; for I am fearfully and wonderfully made: marvellous are thy works; and that my soul knoweth right well."],
   ["Psalm 145:18", "The LORD is nigh unto all them that call upon him, to all that call upon him in truth."],
   ["Psalm 133:1", "Behold, how good and how pleasant it is for brethren to dwell together in unity!"]
  ]
 }
];
