import * as Notifications from "expo-notifications";
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: false,
  }),
});
export const requestPushPermission = async () => {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
};
