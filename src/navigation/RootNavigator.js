import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useStorybookTheme, STORYBOOK_NIGHT_COLORS } from "../theme";

import MainScreen from "../screens/MainScreen";
import GameSetupScreen from "../screens/GameSetupScreen";
import GameSetupPlayersScreen from "../screens/GameSetupPlayersScreen";
import GameSetupSettingsScreen from "../screens/GameSetupSettingsScreen";
import DistributionConfirmationScreen from "../screens/DistributionConfirmationScreen";
import ManualRoleAssignmentScreen from "../screens/ManualRoleAssignmentScreen";
import RoleRevealScreen from "../screens/RoleRevealScreen";
import NarratorHandoffScreen from "../screens/NarratorHandoffScreen";
import CompletionScreen from "../screens/CompletionScreen";
import RoleInformationScreen from "../screens/RoleInformationScreen";
import PreviousGamesScreen from "../screens/PreviousGamesScreen";
import GuideHubScreen from "../screens/GuideHubScreen";
import GuideHowToPlayScreen from "../screens/GuideHowToPlayScreen";
import GuideSettingsScreen from "../screens/GuideSettingsScreen";
import GuideInteractionsScreen from "../screens/GuideInteractionsScreen";
import SecretWordScreen from "../screens/SecretWordScreen";
import NarratorRoleRevealScreen from "../screens/NarratorRoleRevealScreen";
import GameplayScreen from "../screens/gameplay/GameplayScreen";
import StyleGuideScreen from "../screens/StyleGuideScreen";

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const { colors } = useStorybookTheme();

  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: "none",
        contentStyle: { backgroundColor: colors.canvas },
      }}
      initialRouteName="Main"
    >
      <Stack.Screen name="Main" component={MainScreen} />
      <Stack.Screen name="PreviousGames" component={PreviousGamesScreen} />
      <Stack.Screen name="RoleInformation" component={RoleInformationScreen} />
      <Stack.Screen name="GuideHub" component={GuideHubScreen} />
      <Stack.Screen name="GuideHowToPlay" component={GuideHowToPlayScreen} />
      <Stack.Screen name="GuideSettings" component={GuideSettingsScreen} />
      <Stack.Screen name="GuideInteractions" component={GuideInteractionsScreen} />
      <Stack.Screen
        name="SecretWord"
        component={SecretWordScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen name="GameSetup" component={GameSetupScreen} />
      <Stack.Screen name="GameSetupPlayers" component={GameSetupPlayersScreen} />
      <Stack.Screen name="GameSetupSettings" component={GameSetupSettingsScreen} />
      <Stack.Screen
        name="DistributionConfirmation"
        component={DistributionConfirmationScreen}
      />
      <Stack.Screen
        name="ManualRoleAssignment"
        component={ManualRoleAssignmentScreen}
      />
      {/* gestureEnabled disabled during the reveal flow: back-swiping mid-reveal
          could expose the previous player's role or skip the hide step. */}
      <Stack.Screen
        name="RoleReveal"
        component={RoleRevealScreen}
        options={{
          gestureEnabled: false,
          contentStyle: { backgroundColor: STORYBOOK_NIGHT_COLORS.canvas },
        }}
      />
      <Stack.Screen
        name="NarratorHandoff"
        component={NarratorHandoffScreen}
        options={{
          gestureEnabled: false,
          contentStyle: { backgroundColor: STORYBOOK_NIGHT_COLORS.canvas },
        }}
      />
      <Stack.Screen
        name="Completion"
        component={CompletionScreen}
        options={{ gestureEnabled: false }}
      />
      <Stack.Screen
        name="NarratorRoleReveal"
        component={NarratorRoleRevealScreen}
        options={{
          gestureEnabled: false,
          contentStyle: { backgroundColor: STORYBOOK_NIGHT_COLORS.canvas },
        }}
      />
      <Stack.Screen
        name="Gameplay"
        component={GameplayScreen}
        options={{ gestureEnabled: false }}
      />
      {__DEV__ && (
        <Stack.Screen name="StyleGuide" component={StyleGuideScreen} />
      )}
    </Stack.Navigator>
  );
}
