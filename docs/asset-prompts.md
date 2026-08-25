# 六城生产资产生成记录

生成方式：ChatGPT 内置 Image2。第一阶段六城设计板仅作为材质、镜头和光照参考；每城单独生成一张无字母版，再裁切为桌面 1600×700 和移动 900×720。

## 公共提示结构

```text
Use case: stylized-concept
Asset type: production environment background master for an offline children's high-speed-rail typing game
Style/medium: premium handcrafted tabletop diorama and dimensional picture book; layered cut paper, painted warm wood, miniature plaster/stone, glazed water or enamel-like highlights, soft fabric-like foliage; rich tactile detail, natural animated-film lighting, atmospheric perspective and gentle depth of field. Match the supplied six-city style board's lens, horizon and material quality.
Composition: sideways child-eye view from a moving train; strong far/mid/near separation. Keep the recognizable landmark inside the central 45% for a narrow mobile crop. Keep a clean low foreground band for webpage rail/train overlays and parallax. No literal train-window frame.
Constraints: environment only; absolutely no words, Chinese characters, letters, numbers, signs with writing, logos, watermark, UI, keyboard, high-speed train, focal people, window frame, station plaque, border, collage, flat vector look, cheap stickers, existing IP, or photographic collage.
```

## 北京

```text
Primary request: Beijing departure scene in the approved “moving Chinese high-speed-rail miniature travel case” art direction. Create a clean wide side-view landscape designed to be cropped both to 1600×700 desktop and 900×720 mobile.
Scene: early dawn near Beijing South Railway Station; warm red walls, a recognizable but gently simplified central-axis gate/tower silhouette in the middle distance, refined platform lamps, layered Beijing rooflines, pale rosy sunrise, long soft shadows, subtle distant modern city. The feeling is family departure and anticipation, culturally grounded but not solemn.
Color: midnight railway blue shadows, rosy dawn, restrained warm red, cloud cream, small sunshine-yellow lamp highlights.
```

清理提示：

```text
Remove every text-like mark, character, inscription, plaque graphic, symbol, logo, or sign lettering from the architecture, especially the small red sign under the main roof and the pale plaque over the central arch. Replace those areas with matching plain painted wood or plain red wall texture. Change only those markings and preserve composition, geometry, lighting and crop.
```

## 天津

```text
Primary request: bright open morning on the Haihe River; unmistakable Tianjin Eye ferris wheel centered slightly left, a graceful modern bridge, warm historic riverfront architecture balanced by a restrained modern skyline, blue-and-gold river reflections, fresh sky and breezy optimistic travel mood.
Color: clear lake blue, cloud cream, warm sandstone, small sunshine-gold reflections, deep railway-blue shadows.
```

## 济南

```text
Primary request: cool luminous midday spring garden inspired by Jinan's famous springs; a clear jade-blue spring pool centered in frame, several elegant upward water plumes and suspended droplets, concentric ripples, pale stone edges, long drooping willow branches, a restrained waterside pavilion, layered fresh green mountain silhouettes. It should feel cool, lively and magical without fantasy.
Color: Jiangnan jade and spring turquoise, cool sky blue, cloud cream stone, deep railway-blue shadows, tiny sunlight-yellow highlights.
```

清理提示：

```text
Remove every text-like mark, character, inscription, plaque graphic, symbol, logo, or sign lettering from the pavilion, especially the colored horizontal sign under its roof. Replace that sign area with matching plain painted dark green wood and normal architectural trim. Preserve all other scene details.
```

## 南京

```text
Primary request: warm afternoon at an unmistakable Ming city wall and large arched gate, sturdy warm brick and ochre stone, layered battlements, mature plane trees filtering amber light, a restrained distant pagoda/green hill silhouette. Historical depth and dignity, but welcoming and never dark or heavy.
Color: warm brick coral and ochre, plane-tree green, honey sunlight, cloud cream, deep railway-blue shadows.
```

清理提示：

```text
Remove every text-like mark, character, inscription, plaque graphic, symbol, logo, or sign lettering from the city gate, especially the rectangular stone plaque above the arch. Replace it with uninterrupted matching plain weathered brick and stone texture. Preserve all other scene details.
```

## 苏州

```text
Primary request: precise serene golden late afternoon in a Suzhou water town; whitewashed walls and black tile roofs, one classical circular moon gate with lattice detail, an elegant arched stone bridge, narrow canal with quiet reflections, willow branches and restrained flowering plants, layered traditional rooflines. Warm, culturally recognizable, calm and inviting.
Color: cloud cream walls, ink-gray tiles, Jiangnan jade foliage, lake-blue water, warm sunshine gold and railway-blue shadows, tiny restrained vermilion lantern accents without markings.
```

## 上海

```text
Primary request: grand joyful sunset turning into early evening on the Huangpu River; recognizable Bund frontage and clock-tower silhouettes on the left/midground, Pudong skyline on the right with unmistakable Oriental Pearl Tower and refined modern towers, warm river reflections, a few tiny non-branded boats, amber sky transitioning to tasteful first city lights. It is the climactic destination, celebratory but not neon.
Color: sunset coral and amber, river lake blue, early evening railway blue, cloud cream stone, restrained warm city lights; no cyberpunk.
```

## 裁切和编码

```text
desktop: resize to cover, center crop 1600×700, strip metadata, WebP
mobile: resize to cover, center crop 900×720, strip metadata, WebP
```

北京、天津、济南、苏州、上海使用中心焦点；南京移动端在 CSS 中使用 `57% 50%`，苏州 `47% 50%`，上海 `55% 50%`，确保窄屏保留核心地标。
