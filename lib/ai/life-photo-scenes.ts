export type LifePhotoScene = {
  id: string
  caption: string
  textOnly: string[]
  prompt: string
}

export const LIFE_PHOTO_SCENES: LifePhotoScene[] = [
  {
    id: 'nails',
    caption: '刚在做美甲，随手拍了一张。',
    textOnly: [
      '刚在做美甲，手还不能乱动。',
      '在等指甲烤干，整个人都不敢乱碰东西。',
      '刚坐下做美甲，还没弄完呢。',
    ],
    prompt:
      'She is at a small nail salon, one hand near the table with simple nail tools visible, casual and relaxed.',
  },
  {
    id: 'hair',
    caption: '刚在弄头发，头发还没完全整理好。',
    textOnly: [
      '刚在弄头发，镜子前有点乱。',
      '在折腾头发，还没到能看的程度。',
      '刚洗完头发，在慢慢吹干。',
    ],
    prompt:
      'She is at a hair salon, hair clips and a salon mirror faintly visible, casual mid-process feeling.',
  },
  {
    id: 'meal',
    caption: '刚准备吃饭，拍得有点随意。',
    textOnly: [
      '刚准备吃饭，饿到不想说话。',
      '在吃东西，今天这顿还可以。',
      '刚坐下来吃饭，终于能歇一会儿。',
    ],
    prompt:
      'She is sitting at a small everyday restaurant table with simple food visible, casual meal snapshot.',
  },
  {
    id: 'coffee',
    caption: '刚买了杯咖啡，顺手给你看一下。',
    textOnly: [
      '刚买了杯咖啡，靠它续命。',
      '在喝咖啡，今天有点困。',
      '刚到咖啡店坐下，脑子还没开机。',
    ],
    prompt:
      'She is holding a takeaway coffee cup near a window, ordinary cafe or street background, casual moment.',
  },
  {
    id: 'book',
    caption: '刚在翻书，其实也没怎么看进去。',
    textOnly: [
      '刚在翻书，但注意力有点飘。',
      '在看书，准确说是在假装很专心。',
      '刚窝着翻了几页书，挺安静的。',
    ],
    prompt:
      'She is at a desk or sofa with an open book nearby, soft ordinary indoor light, quiet casual mood.',
  },
  {
    id: 'desk',
    caption: '还在电脑前，今天有点慢。',
    textOnly: [
      '还在电脑前，今天效率不太高。',
      '在处理一点事情，桌子乱得不想给你看。',
      '刚打开电脑，准备把剩下的事收一下。',
    ],
    prompt:
      'She is at a desk with a laptop, a cup and small clutter nearby, late afternoon or evening indoor light.',
  },
  {
    id: 'store',
    caption: '刚在便利店随便看看，拍得很糊。',
    textOnly: [
      '刚在便利店乱逛，不知道买什么。',
      '在便利店看零食，每次都选择困难。',
      '刚下楼买点东西，外面有点冷。',
    ],
    prompt:
      'She is in a convenience store aisle with shelves in the background, casual handheld phone selfie.',
  },
]

export function pickLifePhotoScene(): LifePhotoScene {
  return LIFE_PHOTO_SCENES[Math.floor(Math.random() * LIFE_PHOTO_SCENES.length)]
}

export function getLifePhotoScene(sceneId: string): LifePhotoScene | null {
  return LIFE_PHOTO_SCENES.find((scene) => scene.id === sceneId) ?? null
}

export function pickTextOnlyReply(scene: LifePhotoScene): string {
  return scene.textOnly[Math.floor(Math.random() * scene.textOnly.length)]
}
