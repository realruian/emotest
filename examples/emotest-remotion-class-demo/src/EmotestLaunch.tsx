import type {CSSProperties, ReactNode} from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

type SceneId =
  | "opening"
  | "friends"
  | "chat"
  | "memory"
  | "warmth"
  | "photos"
  | "safety"
  | "cta";

type SceneConfig = {
  id: SceneId;
  duration: number;
};

const scenes: SceneConfig[] = [
  {id: "opening", duration: 72},
  {id: "friends", duration: 94},
  {id: "chat", duration: 230},
  {id: "memory", duration: 100},
  {id: "warmth", duration: 116},
  {id: "photos", duration: 214},
  {id: "safety", duration: 96},
  {id: "cta", duration: 70},
];

const sceneEnterFrames = 6;
const sceneLeaveFrames = 6;
const sceneOverlapFrames = 6;

const sceneStarts = scenes.reduce<number[]>((acc, scene, index) => {
  acc.push(index === 0 ? 0 : acc[index - 1] + scenes[index - 1].duration - sceneOverlapFrames);
  return acc;
}, []);

const ease = Easing.bezier(0.16, 1, 0.3, 1);
const snapEase = Easing.bezier(0.12, 0.94, 0.18, 1);
const softInOut = Easing.bezier(0.45, 0, 0.15, 1);
export const EMOTEST_LAUNCH_DURATION =
  scenes.reduce((sum, scene) => sum + scene.duration, 0) - sceneOverlapFrames * (scenes.length - 1);
const totalFrames = EMOTEST_LAUNCH_DURATION;

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

const progress = (frame: number, from: number, to: number, easing = ease) =>
  interpolate(frame, [from, to], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

const mix = (p: number, from: number, to: number) => interpolate(p, [0, 1], [from, to]);

const baseFont =
  '"PingFang SC", "PingFang TC", -apple-system, BlinkMacSystemFont, "Helvetica Neue", "Microsoft YaHei", sans-serif';

const layout = {
  safeX: 96,
  safeWidth: 888,
  brandTop: 92,
  visualCenterX: 540,
  visualCenterY: 620,
  visualHeight: 720,
  captionWidth: 820,
};

const characters = [
  {
    name: "林晚",
    avatar: "emotest/avatars/lin-wan.png",
    color: "#9B8EC4",
    tone: "温柔 · 关系正在变熟",
    line: "还在赶项目吗？",
    memory: "项目压力",
  },
  {
    name: "小鹿",
    avatar: "emotest/avatars/xiao-lu.png",
    color: "#D88C7D",
    tone: "元气室友",
    line: "刚刚发来一张桌边照",
    memory: "轻松一点聊天",
  },
  {
    name: "沈秋",
    avatar: "emotest/avatars/shen-qiu.png",
    color: "#7EA6A1",
    tone: "安静同频",
    line: "记得你最近睡得浅",
    memory: "慢热但稳定",
  },
];

type PhotoMoment = {
  badge: string;
  delay: number;
  foot: string;
  image: string;
  message: string;
  rotate: number;
};

const photoMoments: PhotoMoment[] = [
  {
    badge: "生活照 · 桌边",
    delay: 0,
    foot: "刚泡了杯热的，桌上还摊着没看完的书。",
    image: "emotest/landing/lin-wan-desk-life.jpg",
    message: "想看看你今天过得怎么样。",
    rotate: -1.5,
  },
  {
    badge: "发型 · 窗边",
    delay: 54,
    foot: "刘海好像短了一点，阳光刚好落在窗边。",
    image: "emotest/landing/lin-wan-selfie-window.jpg",
    message: "刚整理完头发，给你看一张。",
    rotate: 1.2,
  },
  {
    badge: "美甲 · 咖啡边",
    delay: 108,
    foot: "浅浅的颜色，拿杯子的时候才发现挺好看。",
    image: "emotest/landing/lin-wan-coffee-pov.jpg",
    message: "今天这个指尖颜色有点喜欢。",
    rotate: -0.8,
  },
];

const photoFlowStep = 570;
const chatBubbleEnterFrames = 14;
const chatBubbleGapFrames = 26;
const chatBubbleDelay = (index: number) => 22 + index * chatBubbleGapFrames;

export const EmotestLaunch = () => (
  <AbsoluteFill style={styles.root}>
    <BackgroundMusic />
    <AmbientBackground />
    <BrandMark />
    {scenes.map((scene, index) => (
      <Sequence
        key={scene.id}
        from={sceneStarts[index]}
        durationInFrames={scene.duration}>
        <SceneFrame scene={scene} index={index} />
      </Sequence>
    ))}
  </AbsoluteFill>
);

const BackgroundMusic = () => (
  <Audio
    src={staticFile("emotest/audio/warm-light-bgm.mp3")}
    volume={(frame) =>
      interpolate(frame, [0, 24, EMOTEST_LAUNCH_DURATION - 42, EMOTEST_LAUNCH_DURATION], [0, 0.52, 0.52, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    }
  />
);

const SceneFrame = ({scene, index}: {scene: SceneConfig; index: number}) => {
  const frame = useCurrentFrame();
  const sceneStyle = getSceneTransition(scene.id, frame, scene.duration, index === scenes.length - 1);

  return (
    <AbsoluteFill style={{...styles.scene, ...sceneStyle}}>
      {scene.id === "opening" && <OpeningScene />}
      {scene.id === "friends" && <FriendsScene />}
      {scene.id === "chat" && <ChatMorphScene />}
      {scene.id === "memory" && <MemoryExtractScene />}
      {scene.id === "warmth" && <WarmthScene />}
      {scene.id === "photos" && <PhotosScene />}
      {scene.id === "safety" && <SafetyScene />}
      {scene.id === "cta" && <CtaScene />}
    </AbsoluteFill>
  );
};

const getSceneTransition = (
  id: SceneId,
  frame: number,
  duration: number,
  isLast: boolean,
): CSSProperties => {
  const enter = progress(frame, 0, sceneEnterFrames);
  const leave = isLast ? 0 : progress(frame, duration - sceneLeaveFrames, duration, Easing.in(Easing.quad));
  const opacity = Math.min(progress(frame, 0, 4), 1 - leave);
  const x = 0;
  const y = mix(enter, 22, 0) - (id === "opening" ? 0 : leave * 16);
  const scale = mix(enter, id === "cta" ? 0.96 : 0.988, 1) + leave * 0.01;
  const rotate = 0;
  const rotateY = 0;
  return {
    opacity,
    transform: `perspective(1200px) translate(${x}px, ${y}px) scale(${scale}) rotate(${rotate}deg) rotateY(${rotateY}deg)`,
  };
};

const AmbientBackground = () => {
  const frame = useCurrentFrame();
  const drift = interpolate(frame, [0, totalFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.sin),
  });

  return (
    <AbsoluteFill
      style={{
        ...styles.ambient,
        backgroundImage:
          `linear-gradient(180deg, rgba(255,255,255,0.72), rgba(246,246,247,0.96)), ` +
          `radial-gradient(ellipse 84% 66% at ${46 + drift * 7}% ${22 + drift * 3}%, rgba(202,190,222,0.18) 0%, rgba(202,190,222,0) 62%), ` +
          `radial-gradient(ellipse 70% 58% at ${10 + drift * 4}% ${66 - drift * 4}%, rgba(245,194,177,0.12) 0%, rgba(245,194,177,0) 58%), ` +
          `radial-gradient(ellipse 68% 58% at ${92 - drift * 6}% ${58 + drift * 3}%, rgba(188,217,204,0.10) 0%, rgba(188,217,204,0) 60%)`,
      }}
    >
      <div style={styles.noiseLayer} />
    </AbsoluteFill>
  );
};

const BrandMark = () => {
  const frame = useCurrentFrame();
  const openingPresence = 1 - progress(frame, 72, 92, Easing.in(Easing.quad));
  const closingPresence = progress(frame, totalFrames - 74, totalFrames - 46);
  const opacity = 0.34 * Math.max(openingPresence, closingPresence);

  return (
    <div style={{...styles.brandMark, opacity}}>
      <span>EMOTEST</span>
      <span style={styles.brandDot} />
    </div>
  );
};

const OpeningScene = () => {
  const frame = useCurrentFrame();
  const text = "把心事，说给会在意你的人。";
  const textExit = progress(frame, 50, 64, Easing.in(Easing.quad));

  return (
    <>
      <VisualStage style={styles.openingStage}>
        <div
          style={{
            ...styles.typewriterLine,
            opacity: 1 - textExit,
            transform: `scale(${1 + textExit * 0.08})`,
          }}
        >
          <TypewriterText text={text} start={6} end={42} cursorUntil={54} />
        </div>
      </VisualStage>
    </>
  );
};

const FriendsScene = () => {
  const frame = useCurrentFrame();
  const captionIn = progress(frame, 64, 74);
  return (
    <>
      <VisualStage style={styles.friendsStage}>
        <div style={styles.friendsCluster}>
          <RoleCard character={characters[0]} delay={0} x={-225} y={-135} rotate={-4} fromX={-310} fromY={0} />
          <RoleCard character={characters[1]} delay={8} x={225} y={-92} rotate={4} fromX={330} fromY={-54} />
          <RoleCard character={characters[2]} delay={16} x={0} y={160} rotate={-2} fromX={76} fromY={292} />
        </div>
      </VisualStage>
      <div
        style={{
          ...styles.friendsStandaloneCaption,
          opacity: captionIn,
          transform: `translate(-50%, -50%) translateY(${mix(captionIn, 18, 0)}px) scale(${mix(captionIn, 0.985, 1)})`,
        }}
      >
        不止一个朋友，每一个都会记得你
      </div>
    </>
  );
};

const ChatMorphScene = () => {
  const frame = useCurrentFrame();
  const panelIn = progress(frame, 0, 18, snapEase);
  const phoneY = mix(panelIn, 290, 155);
  const phoneScale = mix(panelIn, 1.12, 1.18);

  return (
    <>
      <VisualStage style={styles.chatStage}>
        <div
          style={{
            ...styles.phoneLarge,
            transform: `translate(-50%, -50%) translateY(${phoneY}px) scale(${phoneScale})`,
          }}
        >
          <PhoneHeader title="小刘" subtitle="在线 · 记得你的近况" />
          <div style={styles.phoneContent}>
            <ChatBubble role="user" delay={chatBubbleDelay(0)}>
              那明天晚上一起出来玩呀
            </ChatBubble>
            <ChatBubble role="ai" delay={chatBubbleDelay(1)}>
              明天晚上？这么突然...什么安排？
            </ChatBubble>
            <ChatBubble role="user" delay={chatBubbleDelay(2)}>
              吃个饭啊
            </ChatBubble>
            <ChatBubble role="ai" delay={chatBubbleDelay(3)}>
              你最近不是睡不好吗，明天早点休息。吃饭改天。
            </ChatBubble>
            <DayChip delay={chatBubbleDelay(3) + 13}>今天</DayChip>
            <ChatBubble role="user" delay={chatBubbleDelay(4)}>
              呜呜呜我好伤心
            </ChatBubble>
            <ChatBubble role="ai" delay={chatBubbleDelay(5)}>
              心疼。但你最近失眠那么严重，明天该休息。
              <MemoryTag text="想起了 · 严重失眠" delay={chatBubbleDelay(5) + 12} />
            </ChatBubble>
            <ChatBubble role="user" delay={chatBubbleDelay(6)}>
              因为见不到你
            </ChatBubble>
            <ChatBubble role="ai" delay={chatBubbleDelay(7)}>
              别这样...先把身体养好。小雨知道了要难过的。
            </ChatBubble>
          </div>
          <ChatComposer />
        </div>
      </VisualStage>
    </>
  );
};

const MemoryExtractScene = () => {
  const frame = useCurrentFrame();
  const captionIn = progress(frame, 4, 16, snapEase);
  const captionOut = progress(frame, 34, 46, Easing.in(Easing.quad));
  const dockIn = progress(frame, 42, 54, snapEase);
  const visualExit = progress(frame, 84, 96, Easing.in(Easing.quad));

  return (
    <>
      <StandaloneCaption
        style={{
          opacity: captionIn * (1 - captionOut),
          transform: `translate(-50%, -50%) translateY(${mix(captionIn, 18, 0) - captionOut * 18}px) scale(${mix(captionIn, 0.985, 1) + captionOut * 0.025})`,
        }}
      >
        重要的事，会被一条条记住
      </StandaloneCaption>

      <VisualStage style={styles.memoryStage}>
        <div
          style={{
            ...styles.memoryDock,
            opacity: dockIn * (1 - visualExit),
            transform: `translateY(${mix(dockIn, 34, 0) - visualExit * 28}px) scale(${mix(dockIn, 0.97, 1) - visualExit * 0.02})`,
          }}
        >
          <MemoryFile delay={52} title="项目压力" type="近况" />
          <MemoryFile delay={60} title="没有真正下班" type="状态" />
          <MemoryFile delay={68} title="睡得浅" type="睡眠" />
        </div>
      </VisualStage>
    </>
  );
};

const WarmthScene = () => {
  const frame = useCurrentFrame();
  const textP = progress(frame, 0, 14);
  const morphP = progress(frame, 20, 40, softInOut);
  const meterP = progress(frame, 30, 64, Easing.bezier(0.2, 0.9, 0.2, 1));
  const flipP = progress(frame, 48, 72);
  const visualExit = progress(frame, 74, 84, Easing.in(Easing.quad));
  const captionP = progress(frame, 90, 102);
  const warmth = Math.round(mix(meterP, 0, 72));
  const intimacy = Math.round(mix(meterP, 0, 720));

  return (
    <>
      <div
        style={{
          ...styles.centerMorphText,
          opacity: textP * (1 - morphP),
          transform: `translate(-50%, -50%) translateY(${mix(textP, 30, 0) + morphP * 96}px) scale(${1 - morphP * 0.18})`,
        }}
      >
        慢慢变熟
      </div>
      <VisualStage style={styles.centeredVisualStage}>
        <div
          style={{
            ...styles.warmthCluster,
            opacity: 1 - visualExit,
            transform: `translateY(${-visualExit * 28}px) scale(${1 - visualExit * 0.02})`,
          }}
        >
          <div
            style={{
              ...styles.warmthCard,
              opacity: morphP,
              transform: `translate(-50%, -50%) perspective(1200px) rotateX(${mix(morphP, 18, 0)}deg) translateY(${mix(morphP, 82, 0)}px)`,
            }}
          >
            <div style={styles.warmthTop}>
              <span>关系温度</span>
              <span>{warmth}%</span>
            </div>
            <div style={styles.meterTrack}>
              <div style={{...styles.meterFill, width: `${72 * meterP}%`}} />
            </div>
            <div
              style={{
                ...styles.intimacyFace,
                opacity: flipP,
                transform: `perspective(1000px) rotateY(${mix(flipP, 76, 0)}deg)`,
              }}
            >
              <span>亲近度</span>
              <strong>{intimacy} / 1000</strong>
            </div>
          </div>
        </div>
      </VisualStage>
      <StandaloneCaption
        style={{
          opacity: captionP,
          transform: `translate(-50%, -50%) translateY(${mix(captionP, 18, 0)}px) scale(${mix(captionP, 0.985, 1)})`,
        }}
      >
        关系越稳定，关心越自然，也越有边界
      </StandaloneCaption>
    </>
  );
};

const PhotosScene = () => {
  const frame = useCurrentFrame();
  const firstLift = progress(frame, 46, 58, softInOut);
  const secondLift = progress(frame, 100, 112, softInOut);
  const flowShift = mix(firstLift, 0, photoFlowStep) + mix(secondLift, 0, photoFlowStep);
  const visualExit = progress(frame, 174, 186, Easing.in(Easing.quad));
  const captionP = progress(frame, 188, 202);

  return (
    <>
      <VisualStage style={styles.centeredVisualStage}>
        <div
          style={{
            ...styles.photoCluster,
            opacity: 1 - visualExit,
            transform: `translateY(${-visualExit * 34}px) scale(${1 - visualExit * 0.02})`,
          }}
        >
          {photoMoments.map((moment, index) => (
            <PhotoMomentCard key={moment.message} flowShift={flowShift} index={index} moment={moment} />
          ))}
        </div>
      </VisualStage>
      <StandaloneCaption
        style={{
          opacity: captionP,
          transform: `translate(-50%, -50%) translateY(${mix(captionP, 18, 0)}px) scale(${mix(captionP, 0.985, 1)})`,
        }}
      >
        照片不是图库，是关系里的生活感
      </StandaloneCaption>
    </>
  );
};

const SafetyScene = () => {
  const frame = useCurrentFrame();
  const visualExit = progress(frame, 56, 66, Easing.in(Easing.quad));
  const captionP = progress(frame, 70, 82);
  const items = [
    {text: "记忆可删", x0: -360, y0: -94, x: -170, y: -66, delay: 6, rotate: 0},
    {text: "不用于训练", x0: 360, y0: -94, x: 170, y: -66, delay: 14, rotate: 0},
    {text: "角色记忆不混", x0: -360, y0: 112, x: -170, y: 66, delay: 22, rotate: 0},
    {text: "关系有边界", x0: 360, y0: 112, x: 170, y: 66, delay: 30, rotate: 0},
  ];

  return (
    <>
      <VisualStage style={styles.centeredVisualStage}>
        <div
          style={{
            ...styles.safetyCluster,
            opacity: 1 - visualExit,
            transform: `translateY(${-visualExit * 28}px) scale(${1 - visualExit * 0.02})`,
          }}
        >
          <div
            style={{
              ...styles.boundaryLine,
              opacity: progress(frame, 0, 12) * 0.42,
            }}
          />
          {items.map((item) => {
            const p = progress(frame, item.delay, item.delay + 14, snapEase);
            return (
              <div
                key={item.text}
                style={{
                  ...styles.safetyBadge,
                  opacity: p,
                  transform: `translate(-50%, -50%) translate(${mix(p, item.x0, item.x)}px, ${mix(p, item.y0, item.y)}px) rotate(${mix(p, item.rotate * 2.4, item.rotate)}deg) scale(${mix(p, 0.88, 1)})`,
                }}
              >
                <span style={styles.checkMark}>✓</span>
                {item.text}
              </div>
            );
          })}
        </div>
      </VisualStage>
      <StandaloneCaption
        style={{
          opacity: captionP,
          transform: `translate(-50%, -50%) translateY(${mix(captionP, 18, 0)}px) scale(${mix(captionP, 0.985, 1)})`,
        }}
      >
        边界写进产品里
      </StandaloneCaption>
    </>
  );
};

const CtaScene = () => {
  const frame = useCurrentFrame();
  const gather = progress(frame, 0, 32, softInOut);
  const logoP = progress(frame, 28, 44, snapEase);
  const ctaP = progress(frame, 42, 58, snapEase);

  return (
    <VisualStage>
      <div style={styles.ctaScene}>
        <div style={styles.gatherLayer}>
          <div
            style={{
              ...styles.gatherAvatar,
              background: characters[0].color,
              opacity: 1 - logoP,
              transform: `translate(${mix(gather, -330, -70)}px, ${mix(gather, -220, -62)}px) scale(${mix(gather, 1, 0.42)})`,
            }}
          >
            林
          </div>
          <div
            style={{
              ...styles.gatherAvatar,
              background: characters[1].color,
              opacity: 1 - logoP,
              transform: `translate(${mix(gather, 300, 78)}px, ${mix(gather, -170, -62)}px) scale(${mix(gather, 1, 0.42)})`,
            }}
          >
            小
          </div>
          <div
            style={{
              ...styles.gatherMeter,
              opacity: 1 - logoP,
              transform: `translate(${mix(gather, -330, -48)}px, ${mix(gather, 200, 62)}px) scale(${mix(gather, 1, 0.46)})`,
            }}
          >
            <div style={styles.gatherMeterFill} />
          </div>
          <div
            style={{
              ...styles.gatherMemory,
              opacity: 1 - logoP,
              transform: `translate(${mix(gather, 320, 62)}px, ${mix(gather, 190, 58)}px) rotate(${mix(gather, 6, 0)}deg) scale(${mix(gather, 1, 0.44)})`,
            }}
          >
            项目压力
          </div>
        </div>

        <div
          style={{
            ...styles.finalLockup,
            opacity: logoP,
            transform: `translateY(${mix(logoP, 32, 0)}px) scale(${mix(logoP, 0.9, 1)})`,
          }}
        >
          <div style={styles.finalBrand}>EMOTEST</div>
          <div
            style={{
              ...styles.finalCta,
              opacity: ctaP,
              transform: `translateY(${mix(ctaP, 24, 0)}px) scale(${mix(ctaP, 0.9, 1)})`,
            }}
          >
            和 ta 聊聊
          </div>
        </div>
      </div>
    </VisualStage>
  );
};

const VisualStage = ({children, style}: {children: ReactNode; style?: CSSProperties}) => (
  <div style={{...styles.visualStage, ...style}}>{children}</div>
);

const StandaloneCaption = ({children, style}: {children: ReactNode; style?: CSSProperties}) => (
  <div style={{...styles.standaloneCaption, ...style}}>{children}</div>
);

const useSpring = (delay: number, damping = 0.78, stiffness = 90) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return clamp(
    spring({
      frame: Math.max(0, frame - delay),
      fps,
      config: {
        damping: damping * 100,
        stiffness,
        mass: 0.9,
      },
    }),
    0,
    1.08,
  );
};

const RoleCard = ({
  character,
  delay,
  x,
  y,
  rotate,
  fromX,
  fromY,
}: {
  character: (typeof characters)[number];
  delay: number;
  x: number;
  y: number;
  rotate: number;
  fromX: number;
  fromY: number;
}) => {
  const p = useSpring(delay, 0.62, 84);
  const frame = useCurrentFrame();
  const shadowP = progress(frame, delay, delay + 28);
  const exit = progress(frame, 54, 64, Easing.in(Easing.quad));
  const visible = frame >= delay && frame < 64;
  const exitX = x === 0 ? 0 : x > 0 ? 92 : -92;
  const exitY = y > 0 ? 70 : -64;
  return (
    <GlassCard
      style={{
        ...styles.roleCard,
        opacity: visible ? 1 : 0,
        boxShadow: `0 ${mix(shadowP, 6, 22)}px ${mix(shadowP, 14, 46)}px rgba(61,62,76,${mix(shadowP, 0.025, 0.095)})`,
        transform: `translate(-50%, -50%) translate(${mix(p, fromX, x) + exit * exitX}px, ${
          mix(p, fromY, y) + exit * exitY
        }px) scale(${1 - exit * 0.03}) rotate(${mix(p, rotate * 1.8, rotate) + exit * rotate * 0.25}deg)`,
      }}
    >
      <div style={styles.roleCardTop}>
        <Avatar character={character} />
        <div>
          <div style={styles.roleName}>{character.name}</div>
          <div style={styles.roleTone}>{character.tone}</div>
        </div>
      </div>
      <div style={styles.roleLine}>{character.line}</div>
      <div style={styles.roleMemory}>记得 · {character.memory}</div>
    </GlassCard>
  );
};

const TypewriterText = ({
  text,
  start,
  end,
  cursorUntil,
}: {
  text: string;
  start: number;
  end: number;
  cursorUntil: number;
}) => {
  const frame = useCurrentFrame();
  const count = Math.floor(mix(progress(frame, start, end, Easing.linear), 0, text.length));
  return (
    <span style={styles.typewriterText}>
      <span style={styles.typewriterGhost}>{text}</span>
      <span style={styles.typewriterVisible}>
        {text.slice(0, count)}
        {frame < cursorUntil && <Cursor />}
      </span>
    </span>
  );
};

const Cursor = () => {
  const frame = useCurrentFrame();
  return (
    <span style={{...styles.inlineCursor, opacity: Math.floor(frame / 11) % 2 === 0 ? 1 : 0}}>
      |
    </span>
  );
};

const GlassCard = ({children, style}: {children: ReactNode; style?: CSSProperties}) => (
  <div style={{...styles.glassCard, ...style}}>{children}</div>
);

const Avatar = ({character}: {character: (typeof characters)[number]}) => (
  <div style={{...styles.avatar, background: character.color}}>
    <Img src={staticFile(character.avatar)} style={styles.avatarImage} />
  </div>
);

const PhoneHeader = ({title, subtitle}: {title: string; subtitle: string}) => (
  <div style={styles.phoneHeader}>
    <span style={styles.backChevron}>‹</span>
    <div>
      <div style={styles.phoneTitle}>{title}</div>
      <div style={styles.phoneSubtitle}>{subtitle}</div>
    </div>
    <span style={styles.headerDots}>•••</span>
  </div>
);

const DayChip = ({children, delay}: {children: ReactNode; delay: number}) => {
  const frame = useCurrentFrame();
  const p = progress(frame, delay, delay + 8, snapEase);
  return (
    <div
      style={{
        ...styles.dayChipWrap,
        opacity: p,
        transform: `translateY(${mix(p, 12, 0)}px) scale(${mix(p, 0.96, 1)})`,
      }}
    >
      <span style={styles.dayChip}>{children}</span>
    </div>
  );
};

const ChatBubble = ({
  role,
  children,
  delay,
}: {
  role: "user" | "ai";
  children: ReactNode;
  delay: number;
}) => {
  const frame = useCurrentFrame();
  const p = progress(frame, delay, delay + chatBubbleEnterFrames, snapEase);
  const isUser = role === "user";
  return (
    <div
      style={{
        ...styles.bubbleRow,
        justifyContent: isUser ? "flex-end" : "flex-start",
        opacity: p,
        transform: `translate(${isUser ? mix(p, 50, 0) : mix(p, -50, 0)}px, ${mix(p, 18, 0)}px) scale(${mix(p, 0.96, 1)})`,
      }}
    >
      <div style={isUser ? styles.userBubble : styles.aiBubble}>{children}</div>
    </div>
  );
};

const MemoryTag = ({text, delay = 100}: {text: string; delay?: number}) => {
  const frame = useCurrentFrame();
  const p = progress(frame, delay, delay + 8, snapEase);
  return (
    <div
      style={{
        ...styles.memoryTag,
        opacity: p,
        transform: `scale(${mix(p, 0.84, 1)})`,
      }}
    >
      {text}
    </div>
  );
};

const ChatComposer = () => (
  <div style={styles.chatComposer}>
    <div style={styles.composerPlus}>+</div>
    <div style={styles.composerInput}>和小刘说点什么...</div>
    <div style={styles.composerSend}>发送</div>
  </div>
);

const PhotoMomentCard = ({
  flowShift,
  index,
  moment,
}: {
  flowShift: number;
  index: number;
  moment: PhotoMoment;
}) => {
  const frame = useCurrentFrame();
  const requestP = progress(frame, moment.delay + 4, moment.delay + 14, snapEase);
  const cardP = progress(frame, moment.delay + 20, moment.delay + 38, snapEase);
  const cardSpring = useSpring(moment.delay + 20, 0.7, 86);
  const groupY = 24 + index * photoFlowStep - flowShift;
  const groupOpacity = progress(frame, moment.delay + 4, moment.delay + 16);
  const leaveP =
    index < photoMoments.length - 1 ? progress(frame, moment.delay + 58, moment.delay + 72, softInOut) : 0;
  const baseCardScale = mix(cardSpring, 0.88, 1);

  return (
    <div
      style={{
        ...styles.photoMoment,
        opacity: groupOpacity * (1 - leaveP * 0.48),
        transform: `translateY(${groupY}px)`,
      }}
    >
      <div
        style={{
          ...styles.photoRequest,
          opacity: requestP,
          transform: `translate(${mix(requestP, -64, 0)}px, ${mix(requestP, 18, 0)}px) scale(${mix(requestP, 0.96, 1)})`,
        }}
      >
        {moment.message}
      </div>
      <div
        style={{
          ...styles.photoCard,
          opacity: cardP,
          transform: `translate(-50%, -50%) translateY(${mix(cardP, 90, 0)}px) rotate(${mix(cardSpring, moment.rotate * 2.8, moment.rotate)}deg) scale(${baseCardScale})`,
        }}
      >
        <div style={styles.photoMain}>
          <Img src={staticFile(moment.image)} style={styles.photoImage} />
          <span style={styles.photoBadge}>{moment.badge}</span>
        </div>
        <div style={styles.photoFoot}>
          <span>{moment.foot}</span>
        </div>
      </div>
    </div>
  );
};

const MemoryFile = ({
  delay,
  title,
  type,
}: {
  delay: number;
  title: string;
  type: string;
}) => {
  const frame = useCurrentFrame();
  const p = useSpring(delay, 0.68, 92);
  return (
    <GlassCard
      style={{
        ...styles.memoryFile,
        opacity: progress(frame, delay, delay + 8),
        transform: `translateY(${mix(p, 66, 0)}px) scale(${mix(p, 0.9, 1)})`,
      }}
    >
      <div style={styles.memoryFileTop}>
        <span style={styles.memoryDot} />
        <strong>{title}</strong>
        <span style={styles.memoryType}>{type}</span>
      </div>
      <div style={styles.memoryFileText}>来自对话 · 自动保存</div>
    </GlassCard>
  );
};

const styles: Record<string, CSSProperties> = {
  root: {
    backgroundColor: "#F6F6F7",
    color: "#2C2C2C",
    fontFamily: baseFont,
    overflow: "hidden",
  },
  ambient: {
    overflow: "hidden",
  },
  noiseLayer: {
    position: "absolute",
    inset: 0,
    opacity: 0.03,
    backgroundImage:
      "radial-gradient(circle at 20% 30%, rgba(44,44,44,0.08) 0 1px, transparent 1px), radial-gradient(circle at 80% 70%, rgba(44,44,44,0.06) 0 1px, transparent 1px)",
    backgroundSize: "24px 24px, 30px 30px",
    mixBlendMode: "overlay",
  },
  brandMark: {
    alignItems: "center",
    color: "rgba(44,44,44,0.32)",
    display: "flex",
    fontSize: 18,
    fontWeight: 600,
    gap: 14,
    left: layout.safeX,
    letterSpacing: 8,
    position: "absolute",
    top: layout.brandTop,
    zIndex: 20,
  },
  brandDot: {
    background: "rgba(44,44,44,0.22)",
    borderRadius: 999,
    height: 6,
    width: 6,
  },
  scene: {
    position: "relative",
    willChange: "transform, opacity",
  },
  visualStage: {
    alignItems: "center",
    display: "flex",
    height: layout.visualHeight,
    justifyContent: "center",
    left: layout.visualCenterX,
    position: "absolute",
    top: layout.visualCenterY,
    transform: "translate(-50%, -50%)",
    width: layout.safeWidth,
  },
  openingStage: {
    top: "50%",
  },
  centeredVisualStage: {
    top: "50%",
    transform: "translate(-50%, -50%) scale(0.86)",
  },
  standaloneCaption: {
    color: "#2C2C2C",
    display: "flex",
    fontSize: 42,
    fontWeight: 650,
    justifyContent: "center",
    left: "50%",
    letterSpacing: 0,
    lineHeight: 1.22,
    maxWidth: layout.captionWidth,
    position: "absolute",
    textAlign: "center",
    top: "50%",
    width: layout.captionWidth,
  },
  typewriterLine: {
    alignItems: "center",
    color: "#2C2C2C",
    display: "flex",
    fontSize: 50,
    fontWeight: 650,
    justifyContent: "center",
    letterSpacing: 0,
    lineHeight: 1.22,
    maxWidth: 820,
    textAlign: "center",
    whiteSpace: "nowrap",
    width: "100%",
  },
  typewriterText: {
    display: "inline-block",
    position: "relative",
  },
  typewriterGhost: {
    visibility: "hidden",
  },
  typewriterVisible: {
    left: 0,
    position: "absolute",
    top: 0,
    whiteSpace: "nowrap",
  },
  inlineCursor: {
    color: "rgba(44,44,44,0.48)",
    marginLeft: 4,
  },
  friendsStage: {
    height: 820,
    top: "50%",
    transform: "translate(-50%, -50%) scale(0.98)",
    width: 960,
  },
  friendsStandaloneCaption: {
    color: "#2C2C2C",
    fontSize: 42,
    fontWeight: 650,
    left: layout.visualCenterX,
    letterSpacing: 0,
    lineHeight: 1.22,
    maxWidth: layout.captionWidth,
    position: "absolute",
    textAlign: "center",
    top: 720,
    width: layout.captionWidth,
  },
  friendsCluster: {
    height: 660,
    position: "relative",
    width: 920,
  },
  glassCard: {
    background: "linear-gradient(180deg, rgba(255,255,255,0.78), rgba(255,255,255,0.58))",
    border: "1px solid rgba(255,255,255,0.82)",
    boxShadow:
      "0 18px 44px rgba(61,62,76,0.075), 0 6px 16px rgba(61,62,76,0.035), inset 0 1px 0 rgba(255,255,255,0.92)",
    overflow: "hidden",
  },
  roleCard: {
    background: "#FFFFFF",
    border: "1px solid rgba(255,255,255,0.96)",
    borderRadius: 40,
    left: "50%",
    minHeight: 264,
    padding: 34,
    position: "absolute",
    top: "50%",
    width: 460,
  },
  roleCardTop: {
    alignItems: "center",
    display: "flex",
    gap: 18,
  },
  avatar: {
    alignItems: "center",
    borderRadius: 25,
    color: "#FFFFFF",
    display: "flex",
    flexShrink: 0,
    fontSize: 25,
    fontWeight: 650,
    height: 88,
    justifyContent: "center",
    overflow: "hidden",
    width: 88,
  },
  avatarImage: {
    height: "100%",
    objectFit: "cover",
    width: "100%",
  },
  roleName: {
    fontSize: 29,
    fontWeight: 650,
  },
  roleTone: {
    color: "#8C8C92",
    fontSize: 18,
    marginTop: 8,
  },
  roleLine: {
    color: "#2C2C2C",
    fontSize: 25,
    lineHeight: 1.55,
    marginTop: 32,
  },
  roleMemory: {
    background: "rgba(155,142,196,0.12)",
    borderRadius: 999,
    color: "#8E80BC",
    display: "inline-flex",
    fontSize: 16,
    marginTop: 20,
    padding: "9px 16px",
  },
  chatStage: {
    height: "100%",
    left: 0,
    overflow: "hidden",
    top: 0,
    transform: "none",
    width: "100%",
  },
  phoneLarge: {
    background: "#FFFFFF",
    border: "1px solid rgba(255,255,255,0.86)",
    borderRadius: 64,
    boxShadow:
      "0 26px 76px rgba(61,62,76,0.095), 0 8px 20px rgba(61,62,76,0.04), inset 0 1px 0 rgba(255,255,255,0.94)",
    height: 1180,
    left: "50%",
    overflow: "hidden",
    position: "absolute",
    top: "50%",
    width: 680,
  },
  phoneHeader: {
    alignItems: "center",
    background: "rgba(255,255,255,0.70)",
    borderBottom: "1px solid rgba(44,44,44,0.045)",
    display: "grid",
    gridTemplateColumns: "76px 1fr 76px",
    height: 122,
    padding: "0 28px",
    position: "relative",
    textAlign: "center",
    zIndex: 3,
  },
  backChevron: {
    color: "rgba(44,44,44,0.54)",
    fontSize: 48,
    fontWeight: 380,
    justifySelf: "start",
    lineHeight: 1,
  },
  phoneTitle: {
    fontSize: 30,
    fontWeight: 650,
  },
  phoneSubtitle: {
    color: "#9A9AA0",
    fontSize: 20,
    marginTop: 8,
  },
  headerDots: {
    color: "#3D3E4C",
    fontSize: 30,
    letterSpacing: 6,
    justifySelf: "end",
  },
  phoneContent: {
    display: "flex",
    flexDirection: "column",
    gap: 16,
    left: 0,
    overflow: "hidden",
    padding: "44px 34px 16px",
    position: "absolute",
    right: 0,
    top: 122,
  },
  dayChipWrap: {
    display: "flex",
    justifyContent: "center",
  },
  dayChip: {
    background: "rgba(255,255,255,0.70)",
    border: "1px solid rgba(44,44,44,0.04)",
    borderRadius: 999,
    color: "rgba(44,44,44,0.46)",
    fontSize: 20,
    padding: "7px 18px",
  },
  bubbleRow: {
    display: "flex",
  },
  userBubble: {
    background: "rgba(61,62,76,0.94)",
    borderRadius: "28px 28px 10px 28px",
    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.12), 0 3px 8px rgba(61,62,76,0.08)",
    color: "rgba(255,255,255,0.96)",
    fontSize: 24,
    lineHeight: 1.4,
    maxWidth: 390,
    padding: "16px 24px",
  },
  aiBubble: {
    background: "rgba(255,255,255,0.82)",
    border: "1px solid rgba(44,44,44,0.04)",
    borderRadius: "28px 28px 28px 10px",
    boxShadow: "0 2px 8px rgba(61,62,76,0.035)",
    color: "#2C2C2C",
    fontSize: 24,
    lineHeight: 1.44,
    maxWidth: 500,
    padding: "16px 24px",
  },
  memoryTag: {
    background: "rgba(155,142,196,0.10)",
    border: "1px solid rgba(155,142,196,0.18)",
    borderRadius: 999,
    color: "#8E80BC",
    fontSize: 18,
    marginTop: 10,
    padding: "5px 13px",
    transformOrigin: "left center",
    width: "fit-content",
  },
  chatComposer: {
    alignItems: "center",
    background: "rgba(255,255,255,0.78)",
    bottom: 22,
    display: "flex",
    gap: 14,
    left: 24,
    position: "absolute",
    right: 24,
    zIndex: 4,
  },
  composerPlus: {
    color: "#2C2C2C",
    flexShrink: 0,
    fontSize: 44,
    fontWeight: 280,
    lineHeight: 1,
    width: 44,
  },
  composerInput: {
    alignItems: "center",
    background: "rgba(255,255,255,0.82)",
    border: "1px solid rgba(44,44,44,0.07)",
    borderRadius: 20,
    boxShadow: "0 2px 10px rgba(61,62,76,0.06)",
    color: "rgba(44,44,44,0.28)",
    display: "flex",
    flex: 1,
    fontSize: 24,
    height: 62,
    padding: "0 20px",
  },
  composerSend: {
    alignItems: "center",
    background: "rgba(44,44,44,0.10)",
    borderRadius: 20,
    color: "rgba(44,44,44,0.32)",
    display: "flex",
    flexShrink: 0,
    fontSize: 22,
    fontWeight: 600,
    height: 62,
    justifyContent: "center",
    width: 88,
  },
  memoryStage: {
    height: 700,
    top: "50%",
    transform: "translate(-50%, -50%) scale(1.04)",
    width: 820,
  },
  memoryDock: {
    display: "flex",
    flexDirection: "column",
    gap: 28,
    position: "relative",
    width: 680,
  },
  memoryFile: {
    borderRadius: 34,
    padding: "30px 34px",
  },
  memoryFileTop: {
    alignItems: "center",
    display: "flex",
    gap: 16,
    fontSize: 32,
  },
  memoryDot: {
    background: "#9B8EC4",
    borderRadius: 999,
    height: 14,
    width: 14,
  },
  memoryType: {
    background: "rgba(155,142,196,0.14)",
    borderRadius: 999,
    color: "#8E80BC",
    fontSize: 20,
    marginLeft: "auto",
    padding: "8px 15px",
  },
  memoryFileText: {
    color: "#86868C",
    fontSize: 23,
    marginTop: 16,
  },
  centerMorphText: {
    color: "#2C2C2C",
    fontSize: 56,
    fontWeight: 650,
    left: "50%",
    lineHeight: 1.12,
    position: "absolute",
    textAlign: "center",
    top: "50%",
    width: layout.captionWidth,
    zIndex: 2,
  },
  warmthCluster: {
    height: 430,
    position: "relative",
    width: 720,
  },
  warmthCard: {
    background: "rgba(255,255,255,0.72)",
    border: "1px solid rgba(255,255,255,0.86)",
    borderRadius: 36,
    boxShadow: "0 18px 46px rgba(61,62,76,0.075), inset 0 1px 0 rgba(255,255,255,0.9)",
    left: "50%",
    padding: "34px 36px",
    position: "absolute",
    top: "52%",
    width: 620,
  },
  warmthTop: {
    alignItems: "baseline",
    color: "rgba(44,44,44,0.48)",
    display: "flex",
    fontSize: 22,
    justifyContent: "space-between",
  },
  meterTrack: {
    background: "rgba(255,255,255,0.74)",
    borderRadius: 999,
    height: 16,
    marginTop: 24,
    overflow: "hidden",
  },
  meterFill: {
    background: "linear-gradient(90deg, #9B8EC4, #C4B5FD)",
    borderRadius: 999,
    height: "100%",
  },
  intimacyFace: {
    alignItems: "center",
    color: "rgba(44,44,44,0.48)",
    display: "flex",
    fontSize: 20,
    justifyContent: "space-between",
    marginTop: 24,
    transformOrigin: "center",
  },
  photoCluster: {
    height: 600,
    position: "relative",
    width: 820,
  },
  photoMoment: {
    inset: 0,
    position: "absolute",
  },
  photoRequest: {
    background: "#3D3E4C",
    borderRadius: "28px 28px 8px 28px",
    boxShadow: "0 14px 32px rgba(61,62,76,0.095)",
    color: "rgba(255,255,255,0.96)",
    fontSize: 24,
    left: 88,
    lineHeight: 1.45,
    padding: "19px 22px",
    position: "absolute",
    top: 64,
  },
  photoCard: {
    background: "rgba(255,255,255,0.76)",
    border: "1px solid rgba(255,255,255,0.82)",
    borderRadius: 34,
    boxShadow: "0 20px 52px rgba(61,62,76,0.095), inset 0 1px 0 rgba(255,255,255,0.9)",
    left: "50%",
    overflow: "hidden",
    padding: 10,
    position: "absolute",
    top: 330,
    width: 560,
  },
  photoMain: {
    borderRadius: 26,
    height: 330,
    overflow: "hidden",
    position: "relative",
  },
  photoImage: {
    height: "100%",
    objectFit: "cover",
    width: "100%",
  },
  photoBadge: {
    background: "rgba(255,255,255,0.76)",
    borderRadius: 999,
    color: "rgba(44,44,44,0.56)",
    fontSize: 15,
    left: 18,
    padding: "8px 13px",
    position: "absolute",
    top: 18,
  },
  photoFoot: {
    color: "#77777C",
    fontSize: 16,
    lineHeight: 1.55,
    padding: "16px 14px 10px",
  },
  safetyCluster: {
    height: 320,
    position: "relative",
    width: 720,
  },
  boundaryLine: {
    background: "linear-gradient(90deg, rgba(155,142,196,0), rgba(155,142,196,0.55), rgba(155,142,196,0))",
    height: 2,
    left: 132,
    position: "absolute",
    right: 132,
    top: "50%",
    transformOrigin: "center",
  },
  safetyBadge: {
    alignItems: "center",
    background: "rgba(255,255,255,0.72)",
    border: "1px solid rgba(255,255,255,0.86)",
    borderRadius: 999,
    boxShadow: "0 16px 38px rgba(61,62,76,0.08), inset 0 1px 0 rgba(255,255,255,0.9)",
    color: "#2C2C2C",
    display: "flex",
    fontSize: 25,
    fontWeight: 650,
    gap: 12,
    left: "50%",
    padding: "18px 24px",
    position: "absolute",
    top: "50%",
    whiteSpace: "nowrap",
  },
  checkMark: {
    alignItems: "center",
    border: "1px solid rgba(44,44,44,0.22)",
    borderRadius: 999,
    color: "rgba(44,44,44,0.56)",
    display: "flex",
    fontSize: 16,
    height: 30,
    justifyContent: "center",
    width: 30,
  },
  ctaScene: {
    alignItems: "center",
    display: "flex",
    height: "100%",
    justifyContent: "center",
    position: "relative",
    width: "100%",
  },
  gatherLayer: {
    height: 1,
    left: "50%",
    position: "absolute",
    top: "50%",
    width: 1,
  },
  gatherAvatar: {
    alignItems: "center",
    borderRadius: 26,
    boxShadow: "0 14px 36px rgba(61,62,76,0.08)",
    color: "#FFFFFF",
    display: "flex",
    fontSize: 26,
    fontWeight: 650,
    height: 72,
    justifyContent: "center",
    position: "absolute",
    width: 72,
  },
  gatherMeter: {
    background: "rgba(255,255,255,0.74)",
    borderRadius: 999,
    boxShadow: "0 14px 34px rgba(61,62,76,0.08)",
    height: 18,
    overflow: "hidden",
    position: "absolute",
    width: 250,
  },
  gatherMeterFill: {
    background: "#9B8EC4",
    height: "100%",
    width: "72%",
  },
  gatherMemory: {
    background: "rgba(255,255,255,0.76)",
    border: "1px solid rgba(155,142,196,0.12)",
    borderRadius: 24,
    boxShadow: "0 14px 34px rgba(61,62,76,0.08)",
    color: "#8E80BC",
    fontSize: 20,
    fontWeight: 650,
    padding: "18px 24px",
    position: "absolute",
    whiteSpace: "nowrap",
  },
  finalLockup: {
    alignItems: "center",
    display: "flex",
    flexDirection: "column",
  },
  finalBrand: {
    color: "#2C2C2C",
    fontSize: 52,
    fontWeight: 650,
    letterSpacing: 10,
    marginTop: 0,
  },
  finalCta: {
    background: "#3D3E4C",
    borderRadius: 999,
    boxShadow: "0 10px 28px rgba(61,62,76,0.16), 0 0 18px rgba(155,142,196,0.12)",
    color: "#FFFFFF",
    fontSize: 29,
    fontWeight: 650,
    marginTop: 44,
    padding: "20px 56px",
  },
};
