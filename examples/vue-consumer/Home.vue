<script setup lang="ts">
import { ref } from 'vue';
import { InkVerse } from '../../src/vue';
import { motifs, type Motif } from '../../src/main';

const motif = ref<Motif>('lotus-fish');
const dark = ref(false),
  transparent = ref(false),
  interactive = ref(true);
const input = ref<HTMLInputElement>(),
  draft = ref(''),
  message = ref('');
const hour = new Date().getHours();
const greeting =
  hour < 5 || hour >= 22
    ? '夜深了，早点休息。'
    : hour < 12
      ? '早上好，今天也是新的一天。'
      : hour < 18
        ? '下午好，偷得浮生半日闲。'
        : '晚上好，今天过得如何？';
const composing = ref(false);
function clear() {
  draft.value = message.value = '';
  input.value?.focus();
}
function submit() {
  if (composing.value || !draft.value.trim()) return;
  const text = draft.value.trim();
  clear();
  message.value = '本地回显 · ' + text;
}
</script>
<template>
  <div class="home" :class="{ dark }">
    <InkVerse
      :motif="motif"
      :interactive="interactive"
      :theme="dark ? 'dark' : 'light'"
      :background="transparent ? 'transparent' : 'paper'"
    />
    <main>
      <nav :class="{ veil: motif === 'pine-crane' || motif === 'forest-deer' || motif === 'peach-blossom' }">
        <select v-model="motif" aria-label="意象">
          <option v-for="m in motifs" :key="m.id" :value="m.id">{{ m.name }}</option>
        </select>
        <button :aria-pressed="interactive" @click="interactive = !interactive">交互</button>
        <button :aria-pressed="transparent" @click="transparent = !transparent">透明</button>
        <button :aria-pressed="dark" @click="dark = !dark">{{ dark ? '日间' : '夜色' }}</button>
      </nav>
      <section
        :class="{
          pine: motif === 'pine-crane' || motif === 'forest-deer',
          deer: motif === 'forest-deer',
          peach: motif === 'peach-blossom',
            orchid: motif === 'orchid',
            butterfly: motif === 'butterfly',
          mountain: motif === 'mountain',
        }"
      >
        <h1>{{ greeting }}</h1>
        <form @submit.prevent="submit">
          <input
            v-model="draft"
            ref="input"
            placeholder="想聊些什么？"
            aria-label="输入消息"
            @compositionstart="composing = true"
            @compositionend="composing = false"
            @keydown.esc="!composing && clear()"
            @input="message = ''"
          />
          <button type="button" v-if="draft" aria-label="清空" @click="clear">×</button>
          <button type="submit" aria-label="提交" :disabled="!draft.trim()">↑</button>
        </form>
        <output>{{ message }}</output>
      </section>
    </main>
  </div>
</template>
<style scoped>
.home {
  height: 100%;
  position: relative;
  background: #e5ece8;
  color: #303c39;
  --paper: #fffefa;
  --seal: #994634;
  font-family: STSong, SimSun, serif;
}
.dark {
  background: #203132;
  color: #eeeae0;
  --paper: #293132;
  --seal: #e49d80;
  color-scheme: dark;
}
main {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
nav,
form,
output:not(:empty) {
  pointer-events: auto;
}
nav {
  position: absolute;
  right: 4%;
  top: 4%;
  display: flex;
  align-items: center;
  gap: clamp(10px, 2vw, 24px);
  font-size: 14px;
}
button,
select,
input {
  font: inherit;
  background: none;
  border: 0;
  color: inherit;
  cursor: pointer;
  padding: 6px 2px;
}
select {
  border-bottom: 1px solid #8886;
}
option {
  background: var(--paper);
}
button[aria-pressed='true'] {
  color: var(--seal);
  box-shadow: 0 1px;
}
section {
  position: absolute;
  left: 50%;
  top: 43%;
  transform: translate(-50%, -50%);
  width: min(660px, 88%);
}
h1 {
  text-align: center;
  font-weight: 400;
  letter-spacing: 0.06em;
  font-size: clamp(21px, 3vw, 34px);
  line-height: 1.6;
  margin: 0 0 28px;
  text-wrap: balance;
  text-shadow:
    0 0 8px var(--paper),
    0 0 16px var(--paper);
}
form {
  display: flex;
  align-items: center;
  border: 1px solid #8884;
  background: var(--paper);
  box-shadow: 0 6px 26px #1418170c;
  border-radius: 30px;
  padding: 9px 11px 9px 23px;
  gap: 10px;
}
form:focus-within {
  border-color: var(--seal);
}
input {
  min-width: 0;
  flex: 1;
  outline: none;
  cursor: text;
  font: 16px system-ui;
}
form button {
  font: 22px system-ui;
}
button[type='submit'] {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  padding: 0;
  background: var(--seal);
  color: var(--paper);
}
button:disabled {
  opacity: 0.48;
  cursor: default;
}
output {
  position: absolute;
  top: calc(100% + 16px);
  left: 5%;
  max-width: 90%;
  overflow-wrap: anywhere;
  max-height: 18dvh;
  overflow: auto;
  background: var(--paper);
  border-radius: 12px;
}
output:not(:empty) {
  padding: 8px 14px;
}
nav.veil {
  padding-inline: 8px;
  background: color-mix(in srgb, var(--paper) 91%, transparent);
  border-radius: 6px;
}
@media (max-width: 1024px) {
  section {
    width: min(560px, 90%);
    top: 40%;
  }
}
@media (min-aspect-ratio: 1/1) and (max-aspect-ratio: 3/2) {
  section.pine {
    left: 66%;
    width: min(600px, 60%);
  }
}
@media (orientation: portrait) {
  /* 让输入框下缘离开后峰的松冠，保留山景原有的左下取景。 */
  section.mountain {
    top: min(40%, 41% - 70px);
  }
  section.pine {
    top: 40%;
    width: min(520px, 86%);
  }
  .pine h1 {
    width: fit-content;
    margin: 0 auto 12px;
    font-size: clamp(17px, 4.7vw, 26px);
    background: color-mix(in srgb, var(--paper) 88%, transparent);
    box-shadow: 0 0 18px 13px var(--paper);
    border-radius: 8px;
  }
  .pine form {
    padding-block: 4px;
  }
}
@media (max-height: 480px) {
  section.pine {
    left: 62%;
    width: min(540px, 65%);
  }
  section {
    top: 55%;
  }
  h1 {
    font-size: 18px;
    margin-bottom: 8px;
  }
}
/* 鹿头最远伸至约 42% 视口高度对应的横向位置。宽屏仍让表单居中。 */
@media (orientation: landscape) {
  section.deer {
    --panel: min(660px, 56%, 94% - 44dvh);
    left: max(50%, 44dvh + var(--panel) / 2);
    width: var(--panel);
  }
}
@media (orientation: portrait) {
  section.deer {
    left: 50%;
    top: min(36%, 44% - 60px);
  }
}
@media (orientation: portrait) {
  section.peach { top: 48%; }
}
@media (max-height: 510px) and (orientation: landscape) {
  section.peach { top: 46%; width: min(520px, 57%); }
}
section.orchid {
  top: 36%;
}
@media (max-height: 510px) and (orientation: landscape) {
  section.orchid { top: min(36%, 46% - 50px); width: min(520px, 56%); }
}
section.butterfly { top: min(35%, 44% - 74px); }
@media (orientation: portrait) {
  section.butterfly { top: 35%; }
}
@media (orientation: landscape) and (max-height: 570px) {
  section.butterfly { left: 35%; top: 41%; width: min(48%, 460px); }
}
</style>
