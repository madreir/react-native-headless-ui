import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'
import { base, guides, groups, registry, repository, slug } from './catalog.mjs'

const label = ([, en, ru, de]) => ({ label: en, translations: { ru, de } })
export default defineConfig({
  site: 'https://madreir.github.io',
  base,
  trailingSlash: 'always',
  integrations: [
    starlight({
      title: 'React Native Headless UI',
      description: 'Unstyled components and Reanimated motion for React Native on iOS and Android.',
      favicon: '/mark.svg',
      logo: { src: './public/mark.svg', alt: '' },
      social: [{ icon: 'github', label: 'GitHub', href: repository }],
      locales: {
        root: { label: 'English', lang: 'en' },
        ru: { label: 'Русский', lang: 'ru' },
        de: { label: 'Deutsch', lang: 'de' },
      },
      defaultLocale: 'root',
      customCss: ['./src/styles/guide.css'],
      expressiveCode: {
        themes: ['github-light', 'github-dark'],
        defaultProps: { wrap: true },
        styleOverrides: { borderRadius: '0.55rem', codeFontSize: '0.88rem', codeLineHeight: '1.6' },
      },
      sidebar: [
        {
          ...label(['', 'Guide', 'Руководство', 'Anleitung']),
          items: [
            ...guides.map((item) => ({ ...label(item), slug: item[0] })),
            { ...label(['', 'Live playground', 'Интерактивное демо', 'Interaktive Beispiele']), link: 'https://madreir.github.io' + base + '/playground/#examples' },
          ],
        },
        ...groups.map((group) => ({
          ...label(group), collapsed: true,
          items: registry.items.filter(({ group: key }) => group[0] === key)
            .map(({ id, name }) => ({ label: name, slug: slug(id) })),
        })),
      ],
    }),
  ],
})
