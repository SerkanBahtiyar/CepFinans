import { Stack } from 'expo-router';

export default function MainLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="explore" />
      <Stack.Screen name="budgets" />
      <Stack.Screen name="analysis" />
      <Stack.Screen name="transactions" />
      <Stack.Screen name="add-transaction" />
      <Stack.Screen name="edit-transaction" />
      <Stack.Screen name="transaction-detail" />
      <Stack.Screen name="notifications" />
    </Stack>
  );
}