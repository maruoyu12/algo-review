<script setup>
const emit = defineEmits(['pick'])

const entries = [
  {
    key: 'review',
    emoji: '📚',
    title: '我要复习 / 面试',
    desc: '31 个算法，每个都有一句话理解、动态演示、五语言代码和自测。',
    points: ['先懂思路，再看代码', '随机抽题 · 今日复习', '学习进度存在本机'],
    tone: 'lavender',
  },
  {
    key: 'builder',
    emoji: '🧩',
    title: '零基础 / 积木编程',
    desc: '用积木拼出程序结构，支持函数、调用栈慢放和运行前检查，实时生成 JavaScript / Python 代码对照。',
    points: [
      '按编程概念分类的 8 类积木盒',
      '冒泡排序、二分查找、函数示例',
      '函数分步练习 · 错误定位 · 术语卡',
    ],
    tone: 'butter',
  },
]
</script>

<template>
  <main class="welcome">
    <div class="welcome__inner">
      <header class="welcome__hero">
        <div class="welcome__badge">✨ 先懂思路，再看代码</div>
        <h1 class="welcome__title">算法复习 × 积木编程</h1>
        <p class="welcome__lead">
          这里的「算法」= <strong>一步一步解决问题的办法</strong>，不是猜你喜欢的推荐算法。
        </p>
        <p class="welcome__sub">选一个入口开始；下次打开会直接回到你上次选的那一边。</p>
      </header>

      <section class="welcome__grid" aria-label="选择入口">
        <button
          v-for="e in entries"
          :key="e.key"
          class="entrycard"
          :class="`entrycard--${e.tone}`"
          type="button"
          @click="emit('pick', e.key)"
        >
          <div class="entrycard__emoji" aria-hidden="true">{{ e.emoji }}</div>
          <div class="entrycard__title">{{ e.title }}</div>
          <div class="entrycard__desc">{{ e.desc }}</div>
          <ul class="entrycard__points">
            <li v-for="p in e.points" :key="p">{{ p }}</li>
          </ul>
          <div class="entrycard__cta">进入 →</div>
        </button>
      </section>

      <footer class="welcome__foot">不需要登录 · 数据只保存在这台设备的浏览器里</footer>
    </div>
  </main>
</template>

<style scoped>
.welcome {
  min-height: 100vh;
  min-height: 100svh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px 18px;
  background:
    radial-gradient(
      640px 340px at 10% 0%,
      color-mix(in srgb, var(--accent) 15%, transparent),
      transparent 65%
    ),
    radial-gradient(620px 360px at 95% 100%, rgba(244, 180, 120, 0.16), transparent 62%), var(--bg);
  color: var(--text);
}
.welcome__inner {
  width: min(860px, 100%);
  display: flex;
  flex-direction: column;
  gap: 24px;
}
.welcome__hero {
  text-align: center;
}
.welcome__badge {
  display: inline-block;
  padding: 5px 12px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--accent-border);
  background: var(--accent-bg);
  color: var(--text-h);
  font-size: var(--fs-xs);
  font-weight: 600;
}
.welcome__title {
  margin: 14px 0 10px;
  font-size: clamp(26px, 4vw, 36px);
  line-height: 1.2;
  letter-spacing: 0.3px;
}
.welcome__lead {
  margin: 0 auto;
  max-width: 560px;
  font-size: var(--fs-lg);
  line-height: 1.65;
  color: var(--text-h);
}
.welcome__lead strong {
  color: var(--accent);
}
.welcome__sub {
  margin: 8px 0 0;
  font-size: var(--fs-sm);
  color: var(--muted);
}
.welcome__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.entrycard {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  text-align: left;
  gap: 8px;
  padding: 22px;
  border-radius: 22px;
  border: 1.5px solid var(--border);
  background: var(--panel);
  color: var(--text);
  font-family: inherit;
  cursor: pointer;
  box-shadow: var(--shadow);
  transition:
    transform 0.16s ease,
    border-color 0.16s ease,
    box-shadow 0.16s ease;
}
.entrycard:hover {
  transform: translateY(-3px);
  box-shadow: 0 16px 28px -16px rgba(70, 50, 110, 0.35);
}
.entrycard--lavender {
  border-color: color-mix(in srgb, #7c3aed 28%, var(--border));
  background:
    radial-gradient(220px 150px at 100% 0%, rgba(124, 58, 237, 0.14), transparent 70%), var(--panel);
}
.entrycard--butter {
  border-color: color-mix(in srgb, #e8946f 34%, var(--border));
  background:
    radial-gradient(220px 150px at 100% 0%, rgba(255, 190, 140, 0.22), transparent 70%), var(--panel);
}
.entrycard:hover {
  border-color: var(--accent);
}
.entrycard--butter:hover {
  border-color: #e8946f;
}
.entrycard__emoji {
  font-size: 34px;
  line-height: 1.1;
}
.entrycard__title {
  font-size: 20px;
  font-weight: 750;
  color: var(--text-h);
}
.entrycard__desc {
  font-size: var(--fs-md);
  line-height: 1.6;
  color: var(--text);
}
.entrycard__points {
  margin: 4px 0 2px;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: var(--fs-sm);
  color: var(--muted);
}
.entrycard__points li::before {
  content: '✓ ';
  color: var(--accent);
  font-weight: 700;
}
.entrycard--butter .entrycard__points li::before {
  color: #d97955;
}
.entrycard__cta {
  margin-top: auto;
  padding-top: 8px;
  font-size: var(--fs-md);
  font-weight: 700;
  color: var(--accent);
}
.entrycard--butter .entrycard__cta {
  color: #c46a47;
}
.welcome__foot {
  text-align: center;
  color: var(--muted);
  font-size: var(--fs-xs);
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) .welcome {
    background:
      radial-gradient(640px 340px at 10% 0%, rgba(192, 132, 252, 0.16), transparent 65%),
      radial-gradient(620px 360px at 95% 100%, rgba(244, 180, 120, 0.1), transparent 62%), var(--bg);
  }
  :root:not([data-theme='light']) .entrycard--butter .entrycard__cta {
    color: #ffb08c;
  }
}
:root[data-theme='dark'] .welcome {
  background:
    radial-gradient(640px 340px at 10% 0%, rgba(192, 132, 252, 0.16), transparent 65%),
    radial-gradient(620px 360px at 95% 100%, rgba(244, 180, 120, 0.1), transparent 62%), var(--bg);
}
:root[data-theme='dark'] .entrycard--butter .entrycard__cta {
  color: #ffb08c;
}
@media (max-width: 700px) {
  .welcome {
    align-items: flex-start;
    padding: 24px 14px 28px;
  }
  .welcome__inner {
    gap: 18px;
  }
  .welcome__title {
    font-size: 26px;
  }
  .welcome__lead {
    font-size: 15px;
  }
  .welcome__grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .entrycard {
    padding: 18px;
    gap: 6px;
  }
  .entrycard__emoji {
    font-size: 28px;
  }
}
</style>
