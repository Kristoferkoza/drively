import { Tabs } from 'expo-router';

import {
    Bell,
    BookOpen,
    GraduationCap,
    House,
    User,
    type LucideIcon,
} from 'lucide-react-native';

import { useThemeColors } from '@/theme/useThemeColors';

// Bottom tab shell for the authenticated area. Colors/typography come from the
// design tokens; each screen renders its own header via <Screen>, so the tab
// header stays hidden.
export default function TabsLayout() {
    const colors = useThemeColors();
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors['muted-foreground'],
                tabBarStyle: {
                    backgroundColor: colors.surface,
                    borderTopColor: colors.border,
                },
                tabBarLabelStyle: {
                    fontFamily: 'Manrope_400Regular',
                    fontSize: 10,
                },
            }}
        >
            <Tabs.Screen
                name="index"
                options={{ title: 'Start', tabBarIcon: icon(House) }}
            />
            <Tabs.Screen
                name="kursy"
                options={{ title: 'Kursy', tabBarIcon: icon(BookOpen) }}
            />
            <Tabs.Screen
                name="teoria"
                options={{ title: 'Teoria', tabBarIcon: icon(GraduationCap) }}
            />
            <Tabs.Screen
                name="powiadomienia"
                options={{
                    title: 'Powiadomienia',
                    tabBarIcon: icon(Bell),
                }}
            />
            <Tabs.Screen
                name="profil"
                options={{ title: 'Profil', tabBarIcon: icon(User) }}
            />
        </Tabs>
    );
}

// Tab icons take a raw color/size from the navigator, not classNames.
function icon(Icon: LucideIcon) {
    const TabBarIcon = ({ color, size }: { color: string; size: number }) => (
        <Icon color={color} size={size} />
    );
    TabBarIcon.displayName = `TabBarIcon(${Icon.displayName ?? Icon.name})`;
    return TabBarIcon;
}
