import { useCallback, useEffect, useState } from 'react'
import { BackHandler, Keyboard, Linking, StatusBar, View, useColorScheme } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import ClassicExamples from './src/ClassicExamples'
import { Catalog } from './src/studio/Catalog'
import { Detail } from './src/studio/Detail'
import { Trip } from './src/studio/Trip'
import { catalog, routeFromUrl } from './src/studio/library'
import type { Mode, Route } from './src/studio/library'
import { ArrowLeft, BookOpen, Moon, Sun } from './src/studio/icons'
import { Logomark } from './src/studio/Landscape'
import { dark, IconButton, light, styles, Theme, Txt } from './src/studio/ui'

export default function App() {
  const system = useColorScheme()
  const [night, setNight] = useState<boolean>()
  const [{ route, mode, key }, setLocation] = useState<{ route: Route; mode: Mode; key: number }>({
    route: 'catalog', mode: 'Preview', key: 0,
  })
  const c = (night ?? system === 'dark') ? dark : light
  const home = route === 'catalog'
  const navigate = useCallback((route: Route, mode: Mode = 'Preview') => {
    Keyboard.dismiss()
    setLocation(({ key }) => ({ route, mode, key: key + 1 }))
  }, [])
  useEffect(() => {
    let current = true
    function open(url: string) {
      const target = routeFromUrl(url)
      if (target) navigate(target.route, target.mode)
    }
    Linking.getInitialURL().then((url) => { if (url && current) open(url) })
    const subscription = Linking.addEventListener('url', ({ url }) => { current = false; open(url) })
    return () => { current = false; subscription.remove() }
  }, [navigate])
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!home) navigate('catalog')
      return !home
    })
    return () => back.remove()
  }, [navigate, home])

  const subtitle = route === 'trip' ? 'Trip planner' : route === 'classic' ? 'Original demos'
    : catalog.find((entry) => entry.id === route)?.group
  return (
    <GestureHandlerRootView style={[styles.flex, { backgroundColor: c.bg }]}>
      <SafeAreaProvider>
        <Theme.Provider value={c}>
          <StatusBar barStyle={c.dark ? 'light-content' : 'dark-content'} />
          <SafeAreaView style={{ flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
            <View style={[styles.between, { paddingHorizontal: 19, paddingVertical: 9 }]}>
              {home ? (
                <View style={[styles.row, styles.flex]}>
                  <Logomark color={c.ink} />
                  <Txt accessibilityRole="header" style={[styles.h2, styles.flex]}
                    maxFontSizeMultiplier={1.4} adjustsFontSizeToFit numberOfLines={1}>
                    Headless UI
                  </Txt>
                </View>
              ) : (
                <IconButton testID="back" label="Back to catalog" onPress={() => navigate('catalog')}>
                  <ArrowLeft size={21} color={c.ink} />
                </IconButton>
              )}
              {home ? (
                <IconButton testID="open-classic" label="Original demos" onPress={() => navigate('classic')}>
                  <BookOpen size={20} color={c.ink} />
                </IconButton>
              ) : (
                <Txt style={[styles.title, { flexShrink: 1 }]} maxFontSizeMultiplier={1.7}
                  numberOfLines={1} adjustsFontSizeToFit>{subtitle}</Txt>
              )}
              <IconButton testID="theme" label={c.dark ? 'Use light theme' : 'Use dark theme'} onPress={() => setNight(!c.dark)}>
                {c.dark ? <Sun size={21} color={c.ink} /> : <Moon size={20} color={c.ink} />}
              </IconButton>
            </View>
            <View style={{ flex: 1, display: home ? 'flex' : 'none' }} importantForAccessibility={home ? 'auto' : 'no-hide-descendants'} accessibilityElementsHidden={!home}>
              <Catalog navigate={navigate} />
            </View>
            {!home && (route === 'trip' ? <Trip key={key} /> : route === 'classic' ? <ClassicExamples key={key} />
              : <Detail key={key} id={route} initialMode={mode} />)}
          </SafeAreaView>
        </Theme.Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
