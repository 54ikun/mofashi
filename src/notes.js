// What the wizard wrote in the margins of his book of spells (book.js sets it on the page).
//
// The book is his notebook. He made these spells and has lived with what they do: so beside his study of each there
// is what he tried to call it, what it cost him, and what he would rather you did not do. He cannot leave a page
// alone. A spell with nothing here has a clean page: he has not got round to it.
//
//   tried   names he tried for it and struck out, each with what he thought of it afterwards
//   warn    his warning, in red chalk, underlined three times; `after`, what he added under it in ink
//   stuck   a doodle beside that
//   pet     a doodle by his drawing, with a word for it and an arrow to where it happened
//   red     a second thought, in red chalk
//   count   a tally he keeps: of what, how many so far (none: he writes "none."), and a word after it if he has one
//   gold    a note in the ink that glows
//   side    what he wrote up the edge of the page, in the blue ink he uses when he is cross with himself
//   then    a step he has added to how it is cast
//   foot    at the foot of his drawing: a doodle and a word
//   paws    where the cat walked over the page before it was dry, and what he says of that
//   blot    a blot of ink he has given a face: what he calls it
//   by      beside the spell's name in his list: a word (`say`), a mark (`mark`: 'star'), and `arrow` if it points
//           at the spell; `ink`: 'red', 'blue' or his usual brown
//
// The doodles are the pictures in public/book/doodle-*.webp: hen, bucket, cat, tea, wizard, snail, frog, quill,
// cottage, hand, moon, plant.
export const NOTES = {
  fire: {
    tried: [['烫球', '不行。'], ['呼啦', '绝对不行！']],
    warn: '别朝树篱放！！', after: '（树篱已经没了。）',
    pet: ['quill', '我最好的羽毛笔。曾经。'],
    red: '能烧的都会烧。没有什么不能烧。',
    count: ['烧掉的帽子：', 4],
    gold: '暖和。离这本书远点。',
    side: '提醒自己：买个桶。（见「奇点」。）',
    then: '然后用脚踩灭。',
    foot: ['tea', '能煮茶。得多等会儿。'],
  },
  frost: {
    tried: [['哆嗦', '不行。'], ['冰水浇头', '不行。']],
    warn: '别在楼梯上放！！', after: '（我试过两回。）',
    pet: ['frog', '它就在池塘里。它不介意。'],
    red: '鸭子没事。鸭子永远没事。',
    count: ['在冰上摔了：', 6],
    gold: '能熄灭火焰。猜猜我怎么知道的。',
    side: '别舔法杖。别问。',
    then: '然后慢慢走。',
    paws: '猫滑出去了。',
  },
  wind: {
    tried: [['大吹气', '不行。'], ['呼呼', '不行。']],
    warn: '晾衣服时别用！！', after: '（袍子都在隔壁山谷。）',
    pet: ['hen', '母鸡。在天上。'],
    red: '会助长火势。别帮火焰。',
    count: ['吹丢的帽子：', 9],
    gold: '闻起来像个陌生的地方。',
    side: '提醒自己：把帽子钉牢。',
    then: '然后按住帽子。',
    foot: ['wizard', '我，正在追帽子。'],
  },
  growth: {
    tried: [['对不起', '太实诚。'], ['撤回', '不行。']],
    warn: '别在屋里放！！', after: '（厨房现在是片草地。）',
    pet: ['plant', '吃早饭时还是颗种子。'],
    red: '能让烧掉的东西长回来。我学它就是为了这个。',
    count: ['补救成功：', 3],
    gold: '花儿在哼歌。调子又变了。',
    side: '蜗牛赞成。它只赞成这件事。',
    then: '然后说声对不起。',
    foot: ['snail', '它现在住这儿了。'],
    blot: '杰拉尔德。',
  },
  explosion: {
    tried: [['嘭', '太轻了。'], ['超大声', '绝对不行！']],
    warn: '数到三，然后跑！', after: '（我数到了二。）',
    pet: ['hen', '母鸡。现在听不见了。'],
    red: '城堡星期二还在那儿。',
    count: ['剩下的眉毛：', 0],
    gold: '那些圆圈倒挺好看。',
    side: '松手早了就白费劲。千万别打喷嚏。',
    then: '然后跑。再跑远点。',
    foot: ['wizard', '我，又跑远了些。'],
    by: { say: '！！', ink: 'red', big: true },
  },
  singularity: {
    tried: [['空无一物', '不行。'], ['饿点点', '不行。']],
    warn: '别往里看！', after: '（它会看回来。）',
    pet: ['bucket', '就是那只桶。'],
    red: '它吞了井。吞了桶。还吞了星期二。',
    count: ['已经吞了：', 13],
    gold: '它不是饿，就是没礼貌。',
    side: '它满了之前就松手。我也不知道怎样才算满。',
    then: '然后数数母鸡。',
    foot: ['snail', '蜗牛全看见了。'],
    blot: '杰拉尔德。',
  },
  tornado: {
    tried: [['大风', '不行。'], ['转圈圈', '绝对不行！']],
    warn: '离小屋远点！！', after: '（小屋已经没了。）', stuck: 'cottage',
    pet: ['hen', '母鸡。很不高兴。'],
    red: '风跟着法杖走。别挠鼻子。',
    count: ['飞天的母鸡：', 7],
    gold: '它晚上会哼哼。',
    side: '提醒自己：拴牢棚子。还有猫。',
    then: '然后快跑。',
    foot: ['wizard', '我，先走了。'],
    paws: '猫走进风里了。',
    blot: '杰拉尔德。',
    by: { say: '我最喜欢', ink: 'blue', arrow: true },
  },
  time: {
    tried: [['等等', '不行。'], ['再来', '再来。'], ['再来', '够了。']],
    warn: '把时间倒回去。别出声。', after: '（没人看见。也不会有人看见。）',
    pet: ['hen', '母鸡们还记得。'],
    red: '一切都停了。茶还是热的。这招好用！',
    count: ['本周的星期二：', 4],
    gold: '这页是我明天写的。',
    side: '你要是看得见这句话，我就倒得还不够远。',
    then: '然后假装没事。',
    foot: ['tea', '还热着。'],
    blot: '杰拉尔德。（又来了。）',
    by: { say: '再来？再来。' },
  },
  cleave: {
    tried: [['一条线', '太谦虚。'], ['咔嚓', '绝对不行！']],
    warn: '量两遍再动手。', after: '（我只量了一遍。）',
    pet: ['quill', '我的羽毛笔。两截都是。'],
    red: '小山被整个切了下来。现在在溪里。',
    count: ['一分为二：', 11],
    gold: '画线的时候倒挺安静。',
    side: '千万别朝着这本——',
    then: '然后往后退。',
    paws: '猫没事。我查过。两遍。',
    by: { mark: 'star', ink: 'red' },
  },
  zenith: {
    tried: [['小太阳', '一点也不小。'], ['正午', '绝对不行！']],
    warn: '别往下看！', after: '（我往下看了。）',
    pet: ['hen', '母鸡。也跟来了。'],
    red: '它会把你带上天。没人写怎么下来。',
    count: ['平安着陆：', 2],
    gold: '挺暖和。戴好帽子。不，摘下来。',
    side: '提醒自己：碰到云之前就松手。',
    then: '然后当心落地。',
    foot: ['wizard', '我，正在下来。'],
  },
  doom: {
    tried: [['糟了', '太实诚。'], ['完了', '居然没完。']],
    warn: '别念出来！', after: '（我念出来了。）',
    pet: ['hen', '母鸡。飞了上去。回来时气坏了。'],
    red: '什么都飞上天，又全回来了。谁也不知道为什么。',
    count: ['故意施法次数：', 0],
    gold: '小声念反而更糟。',
    side: '那个巫师到现在还不理我。',
    then: '然后假装吃惊。',
    foot: ['wizard', '我，又掉回来了。'],
    by: { say: '别用。', ink: 'red' },
  },
  domain: {
    tried: [['小房间', '太温馨。'], ['室内', '不行。']],
    warn: '别站在我旁边！', after: '（塔就立在我旁边。）',
    pet: ['cat', '猫。不肯进来。真聪明。'],
    red: '里面的东西全都要挨刀。什么都不例外。',
    count: ['剩下的塔：', 0, '（原来有一座）'],
    gold: '水不深，只是看着深。',
    side: '这招是 pmar 教我的。怪 pmar。',
    then: '然后说要快一点，还是慢一点。',
    foot: ['bucket', '拿来盛水的。没帮上忙。'],
  },
  nadir: {
    tried: [['跺脚', '不行。'], ['摔一跤', '绝对不行！']],
    warn: '别站在我下面！', after: '（我就在我下面。）',
    pet: ['frog', '青蛙。原来在这儿有个池塘。'],
    red: '飞上去容易。飞上去不算法术。',
    count: ['欠青蛙的池塘：', 3],
    gold: '云上很安静。也得看路。',
    side: '提醒自己：砸下去之前先选好地方。',
    then: '然后爬出来。',
  },
  gather: {
    tried: [['月亮', '不行。'], ['大搬运', '不行。']],
    warn: '别站在它下面！', after: '（山矮了一截。）',
    pet: ['moon', '不是这个。这个才是月亮。'],
    red: '它想要整片草地。给它一小片就够了。',
    count: ['剩下的山：', 2, '（原来有五座）'],
    gold: '用完记得把草地放回去。',
    side: '太阳还想要回来。还给它。慢慢还。',
    then: '然后跑。跑远点。',
    foot: ['plant', '这个救回来了。'],
  },
};

// And in his list of them all: what is at the foot of each page of it, turn about (a doodle, what he wrote by it in
// red chalk, and a smaller word under that).
export const FEET = [
  { doodle: 'bucket', hand: true, say: '寻物：水桶一只。', small: '（见「奇点」。）' },
  { doodle: 'frog', say: '不是我养的。', small: '（它就是不肯走。）' },
  { doodle: 'snail', say: '还在看第一页。', small: '（让它慢慢看。）' },
  { doodle: 'tea', say: '先喝茶，再施法。', small: '（千万别反过来。）' },
];
