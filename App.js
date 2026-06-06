import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Switch,
  SafeAreaView,
  Alert
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ArrowLeft, Save, Trash2, Check, Plus, BellRing, AlarmClock } from 'lucide-react-native';

const STORAGE_KEY = '@alarms_persistent_data_v2'; // Changed key to completely bypass old corrupted storage data

export default function App() {
  // --- NAVIGATION STATE ---
  const [currentScreen, setCurrentScreen] = useState('List'); 

  // --- COMPONENT DATA ARRAYS ---
  const hoursData = ['', ...Array.from({ length: 12 }, (_, i) => i + 1), ''];
  const minutesData = ['', ...Array.from({ length: 60 }, (_, i) => i < 10 ? `0${i}` : `${i}`), ''];
  const periodsData = ['', 'AM', 'PM', ''];
  const daysOfWeek = [
    { id: 'M', name: 'Monday' },
    { id: 'Tu', name: 'Tuesday' },
    { id: 'W', name: 'Wednesday' },
    { id: 'Th', name: 'Thursday' },
    { id: 'F', name: 'Friday' },
    { id: 'Sa', name: 'Saturday' },
    { id: 'Su', name: 'Sunday' }
  ];

  // --- ALARM INPUT STATES ---
  const [selectedHour, setSelectedHour] = useState(3);
  const [selectedMinute, setSelectedMinute] = useState('04');
  const [selectedPeriod, setSelectedPeriod] = useState('PM');
  const [label, setLabel] = useState('A New Alarm!');
  const [selectedDays, setSelectedDays] = useState(['M']); 

  // --- SAVED ALARMS DATABASE STATE ---
  const [alarmsList, setAlarmsList] = useState([]);

  const ITEM_HEIGHT = 40; 

  // Load clean database records on initialization
  useEffect(() => {
    loadAlarmsFromMemory();
  }, []);

  const loadAlarmsFromMemory = async () => {
    try {
      // Force clearing old legacy storage key to reset device cache completely
      await AsyncStorage.removeItem('@alarms_persistent_data');
      
      const jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
      if (jsonValue != null) {
        setAlarmsList(JSON.parse(jsonValue));
      } else {
        // Fallback default setup matching sample template
        const initialMock = [{
          id: 'default-1',
          time: '3:04 PM',
          label: 'A New Alarm!',
          isEnabled: true,
          days: ['M', 'Tu', 'W', 'Th', 'F', 'Sa', 'Su']
        }];
        setAlarmsList(initialMock);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(initialMock));
      }
    } catch (e) {
      console.log('Error checking safe storage state:', e);
    }
  };

  const saveAlarmsToMemory = async (newList) => {
    try {
      if (Array.isArray(newList)) {
        const jsonValue = JSON.stringify(newList);
        await AsyncStorage.setItem(STORAGE_KEY, jsonValue);
        setAlarmsList(newList);
      }
    } catch (e) {
      console.log('Syncing transaction error:', e);
    }
  };

  const handleScrollDetected = (event, type) => {
    const yOffset = event.nativeEvent.contentOffset.y;
    const index = Math.round(yOffset / ITEM_HEIGHT) + 1; 

    if (type === 'hour' && hoursData[index] !== '') {
      setSelectedHour(hoursData[index]);
    } else if (type === 'minute' && minutesData[index] !== '') {
      setSelectedMinute(minutesData[index]);
    } else if (type === 'period' && periodsData[index] !== '') {
      setSelectedPeriod(periodsData[index]);
    }
  };

  const toggleDaySelection = (id) => {
    if (selectedDays.includes(id)) {
      setSelectedDays(selectedDays.filter(d => d !== id));
    } else {
      setSelectedDays([...selectedDays, id]);
    }
  };

  const handleSaveAlarmConfiguration = () => {
    if (selectedDays.length === 0) {
      Alert.alert('Validation Error', 'Please select at least one active day for your alarm.');
      return;
    }

    const newAlarmObj = {
      id: Date.now().toString(),
      time: `${selectedHour}:${selectedMinute} ${selectedPeriod}`,
      label: label.trim() || 'A New Alarm!',
      isEnabled: true,
      days: [...selectedDays]
    };

    const updatedList = [newAlarmObj, ...alarmsList];
    saveAlarmsToMemory(updatedList);

    // Reset components to standard elements
    setSelectedHour(3);
    setSelectedMinute('04');
    setSelectedPeriod('PM');
    setLabel('A New Alarm!');
    setSelectedDays(['M']);

    setCurrentScreen('List');
  };

  const handleToggleSwitchState = (id) => {
    const altered = alarmsList.map(item => 
      item.id === id ? { ...item, isEnabled: !item.isEnabled } : item
    );
    saveAlarmsToMemory(altered);
  };

  const handleDeleteItem = (id) => {
    const filtered = alarmsList.filter(item => item.id !== id);
    saveAlarmsToMemory(filtered);
  };

  // SCREEN A: LIST VIEW
  const renderListScreen = () => (
    <View style={styles.subContainer}>
      <View style={styles.topBar}>
        <Text style={styles.topBarTitle}>⏰ SimpleAlarms</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        {alarmsList.length === 0 ? (
          <View style={styles.emptyContainer}>
            <AlarmClock color="#2D9CDB" size={48} strokeWidth={1} />
            <Text style={styles.emptyText}>No alarms scheduled. Press the button below to add!</Text>
          </View>
        ) : (
          alarmsList.map((item) => (
            <View key={item.id} style={[styles.alarmCardItem, !item.isEnabled && styles.alarmCardDisabled]}>
              <View style={styles.alarmMetaLeft}>
                <View style={styles.timeRowInline}>
                  <BellRing color={item.isEnabled ? '#2D9CDB' : '#8E8E93'} size={15} style={{ marginRight: 6 }} />
                  <Text style={styles.alarmTimeText}>{item.time}</Text>
                </View>
                <Text style={styles.alarmLabelText}>{item.label}</Text>
                <Text style={styles.activeDaysListText}>{item.days.join(' ')}</Text>
              </View>

              <View style={styles.alarmControlRight}>
                <View style={styles.switchWrapper}>
                  <Switch
                    trackColor={{ false: '#D1D1D6', true: '#A0D2E8' }}
                    thumbColor={item.isEnabled ? '#1D7E9F' : '#F4F3F4'}
                    value={item.isEnabled}
                    onValueChange={() => handleToggleSwitchState(item.id)}
                  />
                  <Text style={styles.captionSmall}>Enable/disable</Text>
                </View>
                <View style={styles.deleteWrapper}>
                  <TouchableOpacity style={styles.btnDelete} onPress={() => handleDeleteItem(item.id)}>
                    <Trash2 color="#D9534F" size={16} />
                  </TouchableOpacity>
                  <Text style={styles.captionSmall}>Delete alarm</Text>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.fabWrapper}>
        <TouchableOpacity style={styles.fabButton} onPress={() => setCurrentScreen('Add')}>
          <Plus color="#FFF" size={26} strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={styles.captionFab}>Add new alarm</Text>
      </View>
    </View>
  );

  // SCREEN B: ADD VIEW
  const renderAddScreen = () => (
    <View style={styles.subContainer}>
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => setCurrentScreen('List')}>
            <ArrowLeft color="#FFF" size={24} />
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>Add Alarm</Text>
        </View>
        <View style={styles.saveWrapper}>
          <TouchableOpacity style={styles.iconBtn} onPress={handleSaveAlarmConfiguration}>
            <Save color="#FFF" size={22} />
          </TouchableOpacity>
          <Text style={styles.captionTopBar}>Save alarm</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollBody} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionHeaderTitle}>⏲️ Time</Text>
        <View style={styles.spinnerMainContainer}>
          <View style={styles.absoluteIndicatorLines} pointerEvents="none" />

          {/* HOUR SCROLLER */}
          <View style={styles.wheelWrapper}>
            <ScrollView
              nestedScrollEnabled={true}
              showsVerticalScrollIndicator={false}
              snapToInterval={ITEM_HEIGHT}
              decelerationRate="fast"
              onMomentumScrollEnd={(e) => handleScrollDetected(e, 'hour')}
              contentOffset={{ y: (selectedHour - 1) * ITEM_HEIGHT }}
            >
              {hoursData.map((h, i) => (
                <View key={i} style={styles.wheelItemBox}>
                  <Text style={[styles.wheelItemText, selectedHour === h && styles.activeWheelText]}>
                    {h}
                  </Text>
                </View>
              ))}
            </ScrollView>
            <Text style={styles.captionWheel}>Hour</Text>
          </View>

          <Text style={styles.spinnerDivider}>:</Text>

          {/* MINUTE SCROLLER */}
          <View style={styles.wheelWrapper}>
            <ScrollView
              nestedScrollEnabled={true}
              showsVerticalScrollIndicator={false}
              snapToInterval={ITEM_HEIGHT}
              decelerationRate="fast"
              onMomentumScrollEnd={(e) => handleScrollDetected(e, 'minute')}
              contentOffset={{ y: parseInt(selectedMinute) * ITEM_HEIGHT }}
            >
              {minutesData.map((m, i) => (
                <View key={i} style={styles.wheelItemBox}>
                  <Text style={[styles.wheelItemText, selectedMinute === m && styles.activeWheelText]}>
                    {m}
                  </Text>
                </View>
              ))}
            </ScrollView>
            <Text style={styles.captionWheel}>Minute</Text>
          </View>

          {/* PERIOD SCROLLER */}
          <View style={styles.wheelWrapper}>
            <ScrollView
              nestedScrollEnabled={true}
              showsVerticalScrollIndicator={false}
              snapToInterval={ITEM_HEIGHT}
              decelerationRate="fast"
              onMomentumScrollEnd={(e) => handleScrollDetected(e, 'period')}
              contentOffset={{ y: (selectedPeriod === 'AM' ? 0 : 1) * ITEM_HEIGHT }}
            >
              {periodsData.map((p, i) => (
                <View key={i} style={styles.wheelItemBox}>
                  <Text style={[styles.wheelItemText, selectedPeriod === p && styles.activeWheelText]}>
                    {p}
                  </Text>
                </View>
              ))}
            </ScrollView>
            <Text style={styles.captionWheel}>AM/PM</Text>
          </View>
        </View>

        <Text style={styles.sectionHeaderTitle}>🏷️ Label</Text>
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.underlineInput}
            value={label}
            onChangeText={setLabel}
            placeholder="A New Alarm!"
            placeholderTextColor="#8CA3B3"
          />
          <Text style={styles.captionInput}>Give your alarm a name</Text>
        </View>

        <Text style={styles.sectionHeaderTitle}>📅 Days</Text>
        <View style={styles.daysListContainer}>
          {daysOfWeek.map((day) => {
            const isChecked = selectedDays.includes(day.id);
            return (
              <TouchableOpacity key={day.id} style={styles.dayRowItem} onPress={() => toggleDaySelection(day.id)}>
                <Text style={[styles.dayRowLabel, isChecked && styles.dayRowLabelActive]}>{day.name}</Text>
                <View style={[styles.checkboxBase, isChecked && styles.checkboxChecked]}>
                  {isChecked && <Check color="#FFF" size={14} strokeWidth={3} />}
                </View>
              </TouchableOpacity>
            );
          })}
          <Text style={styles.captionDays}>Tap to select repeating days</Text>
        </View>

        <View style={styles.saveButtonWrapper}>
          <TouchableOpacity style={styles.btnSetAlarmAction} onPress={handleSaveAlarmConfiguration}>
            <Save color="#FFF" size={18} />
            <Text style={styles.btnSetAlarmText}>Save & Set Alarm</Text>
          </TouchableOpacity>
          <Text style={styles.captionSaveButton}>Store this alarm and return to list</Text>
        </View>
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {currentScreen === 'List' ? renderListScreen() : renderAddScreen()}
    </SafeAreaView>
  );
}

// --- OCEANIC BLUE DESIGN SYSTEM WITH CAPTIONS ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#EFF6FF' }, // soft ocean background
  subContainer: { flex: 1 },
  topBar: { 
    height: 60, 
    backgroundColor: '#1D7E9F', // deep sea blue
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: 16, 
    elevation: 4 
  },
  topBarLeft: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { padding: 8 },
  topBarTitle: { color: '#FFF', fontSize: 20, fontWeight: '700', marginLeft: 8 },
  saveWrapper: { alignItems: 'center', marginRight: 4 },
  captionTopBar: { fontSize: 8, color: '#B8E0F0', marginTop: 2, textAlign: 'center' },
  scrollBody: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 100 },
  alarmCardItem: { 
    backgroundColor: '#FFFFFF', 
    borderRadius: 20, 
    padding: 16, 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 12,
    shadowColor: '#A0C4D8',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2
  },
  alarmCardDisabled: { opacity: 0.5 },
  alarmMetaLeft: { flex: 1 },
  timeRowInline: { flexDirection: 'row', alignItems: 'center' },
  alarmTimeText: { fontSize: 24, fontWeight: 'bold', color: '#0A3A4A' },
  alarmLabelText: { fontSize: 13, color: '#5A6E7A', marginVertical: 2 },
  activeDaysListText: { fontSize: 12, color: '#1D7E9F', fontWeight: '600', marginTop: 2 },
  alarmControlRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  switchWrapper: { alignItems: 'center' },
  deleteWrapper: { alignItems: 'center' },
  btnDelete: { padding: 6, backgroundColor: '#FFEFEF', borderRadius: 20, marginTop: 2 },
  captionSmall: { fontSize: 9, color: '#6D8EAA', marginTop: 4, textAlign: 'center' },
  emptyContainer: { alignItems: 'center', marginTop: 80 },
  emptyText: { color: '#5A6E7A', marginTop: 12, textAlign: 'center', fontSize: 13, paddingHorizontal: 30 },
  fabWrapper: { position: 'absolute', bottom: 30, right: 24, alignItems: 'center' },
  fabButton: { 
    backgroundColor: '#1D7E9F', 
    width: 56, 
    height: 56, 
    borderRadius: 28, 
    justifyContent: 'center', 
    alignItems: 'center', 
    elevation: 5,
    shadowColor: '#0A3A4A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 4
  },
  captionFab: { fontSize: 9, color: '#1D7E9F', marginTop: 6, fontWeight: '500' },
  sectionHeaderTitle: { fontSize: 18, fontWeight: '700', color: '#0F4C6B', marginTop: 16, marginBottom: 6 },
  spinnerMainContainer: { 
    flexDirection: 'row', 
    justifyContent: 'center', 
    alignItems: 'center', 
    backgroundColor: '#FFF', 
    borderRadius: 28, 
    height: 140, 
    marginVertical: 4, 
    position: 'relative', 
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#D9EAF5'
  },
  wheelWrapper: { height: 120, width: 70, alignItems: 'center' },
  wheelItemBox: { height: 40, justifyContent: 'center', alignItems: 'center' },
  wheelItemText: { fontSize: 15, color: '#B0C4DE', fontWeight: '500' },
  activeWheelText: { fontSize: 22, fontWeight: 'bold', color: '#0A3A4A' },
  spinnerDivider: { fontSize: 24, fontWeight: 'bold', color: '#0A3A4A', marginHorizontal: 8 },
  absoluteIndicatorLines: { 
    position: 'absolute', 
    height: 42, 
    width: '85%', 
    borderTopWidth: 1.5, 
    borderBottomWidth: 1.5, 
    borderColor: '#A0D2E8' 
  },
  captionWheel: { fontSize: 9, color: '#6D8EAA', marginTop: 4, textAlign: 'center' },
  inputContainer: { backgroundColor: '#FFF', borderRadius: 20, paddingHorizontal: 16, paddingVertical: 12, marginVertical: 4 },
  underlineInput: { fontSize: 16, color: '#0A3A4A', paddingVertical: 4, borderBottomWidth: 1.5, borderBottomColor: '#A0D2E8', fontWeight: '500' },
  captionInput: { fontSize: 9, color: '#6D8EAA', marginTop: 6 },
  daysListContainer: { backgroundColor: '#FFF', borderRadius: 24, paddingHorizontal: 16, marginVertical: 4 },
  dayRowItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: '#E2E8F0' },
  dayRowLabel: { fontSize: 15, color: '#5A6E7A', fontWeight: '500' },
  dayRowLabelActive: { color: '#0A3A4A', fontWeight: '600' },
  checkboxBase: { width: 22, height: 22, borderRadius: 8, borderWidth: 2, borderColor: '#A0D2E8', justifyContent: 'center', alignItems: 'center' },
  checkboxChecked: { backgroundColor: '#1D7E9F', borderColor: '#1D7E9F' },
  captionDays: { fontSize: 9, color: '#6D8EAA', textAlign: 'center', marginVertical: 10, marginBottom: 12 },
  saveButtonWrapper: { marginTop: 24, marginBottom: 40, alignItems: 'center' },
  btnSetAlarmAction: { 
    backgroundColor: '#1D7E9F', 
    borderRadius: 20, 
    paddingVertical: 15, 
    flexDirection: 'row', 
    justifyContent: 'center', 
    alignItems: 'center', 
    width: '100%',
    shadowColor: '#0A3A4A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4
  },
  btnSetAlarmText: { color: '#FFF', fontSize: 15, fontWeight: '700', marginLeft: 6 },
  captionSaveButton: { fontSize: 9, color: '#6D8EAA', marginTop: 6 }
});