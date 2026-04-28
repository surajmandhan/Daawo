import { Stack } from 'expo-router'

export default function AuthRoutesLayout() {
  return (
    <Stack 
      screenOptions={{ 
        headerShown: false,
        contentStyle: { backgroundColor: '#030B17' },
        animation: 'slide_from_right'
      }} 
    />
  )
}
