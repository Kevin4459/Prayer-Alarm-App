import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as Notifications from "expo-notifications";
import { Audio } from "expo-av";
import DateTimePicker from "@react-native-community/datetimepicker";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const VERSES = [
  {
    text: "Walk by the Spirit, and you will not gratify the desires of the flesh.",
    ref: "Galatians 5:16",
  },
  {
    text: "Create in me a clean heart, O God, and renew a right spirit within me.",
    ref: "Psalm 51:10",
  },
  {
    text: "Since we live by the Spirit, let us keep in step with the Spirit.",
    ref: "Galatians 5:25",
  },
  {
    text: "The Lord is my strength and my shield; my heart trusts in him, and he helps me.",
    ref: "Psalm 28:7",
  },
];

function makeMathQuestion() {
  const a = Math.floor(Math.random() * 10) + 3;
  const b = Math.floor(Math.random() * 10) + 3;

  return {
    question: `${a} + ${b}`,
    answer: String(a + b),
  };
}

export default function App() {
  const [screen, setScreen] = useState("setup");

  const [morningTime, setMorningTime] = useState(new Date());
  const [freeTime, setFreeTime] = useState(new Date());

  const [showMorningPicker, setShowMorningPicker] = useState(false);
  const [showFreePicker, setShowFreePicker] = useState(false);

  const [alarmSound, setAlarmSound] = useState(null);

  const [mathIndex, setMathIndex] = useState(0);
  const [mathAnswer, setMathAnswer] = useState("");
  const [mathQuestions, setMathQuestions] = useState([
    makeMathQuestion(),
    makeMathQuestion(),
    makeMathQuestion(),
  ]);

  const verse = useMemo(() => {
    return VERSES[Math.floor(Math.random() * VERSES.length)];
  }, [screen]);

  useEffect(() => {
    requestNotificationPermission();

    return () => {
      if (alarmSound) {
        alarmSound.unloadAsync();
      }
    };
  }, []);

  async function requestNotificationPermission() {
    const { status } = await Notifications.requestPermissionsAsync();

    if (status !== "granted") {
      Alert.alert(
        "Notifications needed",
        "Turn on notifications so the prayer alarm and Bible reminders can work."
      );
    }
  }

  function formatTime(date) {
    return date.toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  async function playAlarmSound() {
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
      });

      const { sound } = await Audio.Sound.createAsync(
        {
          uri: "https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg",
        },
        {
          shouldPlay: true,
          isLooping: true,
          volume: 1.0,
        }
      );

      setAlarmSound(sound);
    } catch (error) {
      Alert.alert("Sound error", "Could not play alarm sound.");
      console.log(error);
    }
  }

  async function stopAlarmSound() {
    try {
      if (alarmSound) {
        await alarmSound.stopAsync();
        await alarmSound.unloadAsync();
        setAlarmSound(null);
      }
    } catch (error) {
      console.log(error);
    }
  }

  async function scheduleMorningAlarm() {
    const hour = morningTime.getHours();
    const minute = morningTime.getMinutes();

    await Notifications.cancelAllScheduledNotificationsAsync();

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Prayer Break",
        body: "Start your day with God. Open the app and complete your morning reset.",
        sound: true,
      },
      trigger: {
        type: "calendar",
        hour,
        minute,
        repeats: true,
      },
    });

    Alert.alert(
      "Morning alarm set",
      `Your prayer alarm is set for ${formatTime(morningTime)}.`
    );
  }

  async function scheduleFreeTimeReminder() {
    const hour = freeTime.getHours();
    const minute = freeTime.getMinutes();

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Bible Reminder",
        body: "You said you were free now. You should read your Bible.",
        sound: true,
      },
      trigger: {
        type: "calendar",
        hour,
        minute,
        repeats: false,
      },
    });

    Alert.alert(
      "Reminder set",
      `Bible reminder set for ${formatTime(freeTime)}.`
    );

    setScreen("done");
  }

  async function startMorningFlow() {
    setMathIndex(0);
    setMathAnswer("");
    setMathQuestions([
      makeMathQuestion(),
      makeMathQuestion(),
      makeMathQuestion(),
    ]);

    await playAlarmSound();
    setScreen("prayer");
  }

  function checkMathAnswer() {
    const current = mathQuestions[mathIndex];

    if (mathAnswer.trim() !== current.answer) {
      Alert.alert("Try again", "That answer is not right yet.");
      return;
    }

    if (mathIndex === mathQuestions.length - 1) {
      setMathAnswer("");
      setScreen("verse");
    } else {
      setMathIndex(mathIndex + 1);
      setMathAnswer("");
    }
  }

  async function finishVerse() {
    await stopAlarmSound();
    setScreen("freeTime");
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        {screen === "setup" && (
          <View style={styles.card}>
            <Text style={styles.title}>Prayer Alarm</Text>
            <Text style={styles.subtitle}>
              Set your morning prayer alarm, then start your daily reset.
            </Text>

            <Text style={styles.label}>Morning alarm time</Text>

            <TouchableOpacity
              style={styles.timePickerButton}
              onPress={() => setShowMorningPicker(true)}
            >
              <Text style={styles.timePickerText}>
                {formatTime(morningTime)}
              </Text>
            </TouchableOpacity>

            {showMorningPicker && (
              <DateTimePicker
                value={morningTime}
                mode="time"
                display="spinner"
                onChange={(event, selectedDate) => {
                  setShowMorningPicker(false);
                  if (selectedDate) setMorningTime(selectedDate);
                }}
              />
            )}

            <TouchableOpacity
              style={styles.button}
              onPress={scheduleMorningAlarm}
            >
              <Text style={styles.buttonText}>Set Morning Alarm</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={startMorningFlow}
            >
              <Text style={styles.secondaryButtonText}>
                Start Morning Reset Now
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {screen === "prayer" && (
          <View style={styles.card}>
            <Text style={styles.title}>Prayer Break</Text>
            <Text style={styles.bigText}>
              Lord, guide me today. Help me choose You over my flesh. Lead me by
              Your Holy Spirit. Amen.
            </Text>

            <TouchableOpacity
              style={styles.button}
              onPress={() => setScreen("math")}
            >
              <Text style={styles.buttonText}>I Prayed</Text>
            </TouchableOpacity>
          </View>
        )}

        {screen === "math" && (
          <View style={styles.card}>
            <Text style={styles.title}>Wake-Up Math</Text>
            <Text style={styles.subtitle}>
              Question {mathIndex + 1} of {mathQuestions.length}
            </Text>

            <Text style={styles.mathQuestion}>
              {mathQuestions[mathIndex].question}
            </Text>

            <TextInput
              style={styles.input}
              value={mathAnswer}
              onChangeText={setMathAnswer}
              keyboardType="number-pad"
              placeholder="Answer"
            />

            <TouchableOpacity style={styles.button} onPress={checkMathAnswer}>
              <Text style={styles.buttonText}>Submit</Text>
            </TouchableOpacity>
          </View>
        )}

        {screen === "verse" && (
          <View style={styles.card}>
            <Text style={styles.title}>Today's Verse</Text>
            <Text style={styles.bigText}>“{verse.text}”</Text>
            <Text style={styles.reference}>— {verse.ref}</Text>

            <TouchableOpacity style={styles.button} onPress={finishVerse}>
              <Text style={styles.buttonText}>I Read It</Text>
            </TouchableOpacity>
          </View>
        )}

        {screen === "freeTime" && (
          <View style={styles.card}>
            <Text style={styles.title}>What time are you free today?</Text>
            <Text style={styles.subtitle}>
              I'll remind you later to read your Bible.
            </Text>

            <Text style={styles.label}>Free time today</Text>

            <TouchableOpacity
              style={styles.timePickerButton}
              onPress={() => setShowFreePicker(true)}
            >
              <Text style={styles.timePickerText}>{formatTime(freeTime)}</Text>
            </TouchableOpacity>

            {showFreePicker && (
              <DateTimePicker
                value={freeTime}
                mode="time"
                display="spinner"
                onChange={(event, selectedDate) => {
                  setShowFreePicker(false);
                  if (selectedDate) setFreeTime(selectedDate);
                }}
              />
            )}

            <TouchableOpacity
              style={styles.button}
              onPress={scheduleFreeTimeReminder}
            >
              <Text style={styles.buttonText}>Set Bible Reminder</Text>
            </TouchableOpacity>
          </View>
        )}

        {screen === "done" && (
          <View style={styles.card}>
            <Text style={styles.title}>You're Set</Text>
            <Text style={styles.bigText}>
              Good job starting your day with God. Keep walking by the Spirit.
            </Text>

            <TouchableOpacity
              style={styles.button}
              onPress={() => setScreen("setup")}
            >
              <Text style={styles.buttonText}>Back Home</Text>
            </TouchableOpacity>
          </View>
        )}

        <Text style={styles.footer}>
          Note: iPhone limits true alarm behavior. The notification wakes you,
          then the alarm sound plays when the morning reset starts.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f7f6f2",
  },
  content: {
    padding: 20,
    paddingBottom: 50,
  },
  card: {
    backgroundColor: "white",
    borderRadius: 22,
    padding: 22,
    marginTop: 20,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  title: {
    fontSize: 30,
    fontWeight: "800",
    marginBottom: 12,
    color: "#1f2937",
  },
  subtitle: {
    fontSize: 16,
    color: "#4b5563",
    marginBottom: 18,
    lineHeight: 23,
  },
  label: {
    fontSize: 15,
    fontWeight: "700",
    color: "#374151",
    marginTop: 10,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    padding: 14,
    fontSize: 18,
    marginBottom: 12,
    backgroundColor: "#fafafa",
  },
  timePickerButton: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    backgroundColor: "#fafafa",
  },
  timePickerText: {
    fontSize: 22,
    fontWeight: "800",
    color: "#111827",
  },
  button: {
    backgroundColor: "#2563eb",
    padding: 16,
    borderRadius: 14,
    marginTop: 10,
    alignItems: "center",
  },
  buttonText: {
    color: "white",
    fontSize: 17,
    fontWeight: "800",
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: "#2563eb",
    padding: 16,
    borderRadius: 14,
    marginTop: 12,
    alignItems: "center",
  },
  secondaryButtonText: {
    color: "#2563eb",
    fontSize: 17,
    fontWeight: "800",
  },
  bigText: {
    fontSize: 21,
    lineHeight: 32,
    color: "#111827",
    marginBottom: 18,
  },
  reference: {
    fontSize: 18,
    fontWeight: "700",
    color: "#374151",
    marginBottom: 16,
  },
  mathQuestion: {
    fontSize: 48,
    fontWeight: "900",
    color: "#111827",
    textAlign: "center",
    marginVertical: 20,
  },
  footer: {
    textAlign: "center",
    color: "#6b7280",
    marginTop: 20,
    fontSize: 13,
  },
});