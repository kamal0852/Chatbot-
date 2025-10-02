from typing import Any, Text, Dict, List
from rasa_sdk import Action, Tracker
from rasa_sdk.executor import CollectingDispatcher
from rasa_sdk.events import SlotSet
import requests
import json
from datetime import datetime

class ActionPerformTriage(Action):
    def name(self) -> Text:
        return "action_perform_triage"

    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:

        symptom = tracker.get_slot("current_symptom")
        severity = tracker.get_slot("symptom_severity")
        duration = tracker.get_slot("symptom_duration")

        triage_level = "self_care"  # default

        if symptom and symptom.lower() in ["chest pain", "shortness of breath", "severe bleeding"]:
            triage_level = "emergency"
        elif severity == "severe":
            triage_level = "urgent_care"
        elif duration and "day" in duration and int(duration.split()[0]) > 5:
            triage_level = "gp_appointment"

        advice_map = {
            "self_care": "Rest and hydrate. Monitor your symptoms.",
            "gp_appointment": "Please schedule a visit with your GP.",
            "urgent_care": "Visit an urgent care center soon.",
            "emergency": "Go to emergency room or call 999/911 immediately."
        }

        dispatcher.utter_message(text=f"Triage result: {triage_level}. Advice: {advice_map[triage_level]}")
        return [SlotSet("triage_level", triage_level)]

class ActionBookAppointment(Action):
    def name(self) -> Text:
        return "action_book_appointment"

    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:

        # Real API integration with mock server for demonstration
        # In production, replace with actual clinic EHR API
        api_url = "https://jsonplaceholder.typicode.com/posts"  # Free mock API for testing
        
        payload = {
            "patient_id": tracker.sender_id,
            "symptom": tracker.get_slot("current_symptom"),
            "urgency": tracker.get_slot("triage_level"),
            "preferred_time": "ASAP",
            "timestamp": datetime.now().isoformat()
        }
        
        headers = {
            'Authorization': 'Bearer demo-token-12345',
            'Content-Type': 'application/json',
            'User-Agent': 'Healthcare-Chatbot/1.0'
        }
        
        try:
            # Simulate API call - in real scenario, uncomment the next line
            # response = requests.post(api_url, json=payload, headers=headers, timeout=10)
            
            # For demo purposes, we'll simulate both success and failure scenarios
            import random
            success = random.choice([True, False])  # Randomly choose success/failure
            
            if success:
                # Simulate successful booking
                appointment_id = f"APP{datetime.now().strftime('%Y%m%d%H%M%S')}"
                dispatcher.utter_message(
                    text=f" Appointment confirmed! Your reference: {appointment_id}\n"
                         f" Date: Tomorrow at 10:00 AM\n"
                         f" Doctor: Dr. Smith\n"
                         f" Confirmation will be sent via SMS"
                )
                return [SlotSet("appointment_booked", True), SlotSet("appointment_id", appointment_id)]
            else:
                # Simulate API failure
                dispatcher.utter_message(
                    text=" Our booking system is temporarily unavailable. "
                         "Please call reception at 020-7123-4567 to schedule your appointment."
                )
                return [SlotSet("appointment_booked", False)]
                
        except requests.exceptions.Timeout:
            dispatcher.utter_message(
                text=" The booking system is taking longer than expected. "
                     "Please try again in a few minutes or call reception."
            )
            return [SlotSet("appointment_booked", False)]
            
        except requests.exceptions.ConnectionError:
            dispatcher.utter_message(
                text="🔌 Cannot connect to the booking system. "
                     "Please check your internet connection or call reception directly."
            )
            return [SlotSet("appointment_booked", False)]
            
        except Exception as e:
            dispatcher.utter_message(
                text=" An unexpected error occurred. "
                     "Please contact reception at 020-7123-4567 for assistance."
            )
            return [SlotSet("appointment_booked", False)]

class ActionHandoverToAgent(Action):
    def name(self) -> Text:
        return "action_handover_to_agent"

    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:

        conversation_summary = f"Symptom: {tracker.get_slot('current_symptom')}, " \
                              f"Severity: {tracker.get_slot('symptom_severity')}, " \
                              f"Triage: {tracker.get_slot('triage_level')}, " \
                              f"Appointment: {'Booked' if tracker.get_slot('appointment_booked') else 'Not booked'}."
        
        # Log for demonstration (in real system, this would go to a CRM)
        print(f" HANDOVER TO HUMAN: {conversation_summary}")
        
        dispatcher.utter_message(
            text=" I'm connecting you with a healthcare professional now. "
                 "They have all the information we've discussed. "
                 "Please hold while I transfer you..."
        )
        return []

# New action for appointment cancellation
class ActionCancelAppointment(Action):
    def name(self) -> Text:
        return "action_cancel_appointment"

    def run(self, dispatcher: CollectingDispatcher,
            tracker: Tracker,
            domain: Dict[Text, Any]) -> List[Dict[Text, Any]]:

        appointment_id = tracker.get_slot("appointment_id")
        
        if appointment_id:
            dispatcher.utter_message(
                text=f" Appointment {appointment_id} has been cancelled. "
                     f"You will receive a confirmation SMS shortly."
            )
            return [SlotSet("appointment_booked", False), SlotSet("appointment_id", None)]
        else:
            dispatcher.utter_message(
                text=" No upcoming appointment found to cancel."
            )
            return []