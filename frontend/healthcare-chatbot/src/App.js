import React, { useState, useRef, useEffect } from 'react';
import './App.css';

function App() {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  // Scroll to bottom of chat
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Welcome message when component loads
  useEffect(() => {
    setMessages([
      {
        id: 1,
        text: "Hello! I'm your Healthcare Assistant. I can help with symptom assessment and medical guidance. How can I help you today?",
        sender: 'bot',
        timestamp: new Date().toLocaleTimeString()
      }
    ]);
  }, []);

  // Send message to Rasa backend
  const sendMessageToRasa = async (message) => {
    try {
      const response = await fetch('http://localhost:5005/webhooks/rest/webhook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: 'user',
          message: message
        })
      });

      if (!response.ok) {
        throw new Error('Network response was not ok');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error connecting to Rasa:', error);
      return [{ text: "I'm having trouble connecting to the medical system. Please make sure the Rasa server is running on port 5005." }];
    }
  };

  // Handle sending messages
  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!inputMessage.trim()) return;

    // Add user message to chat
    const userMessage = {
      id: Date.now(),
      text: inputMessage,
      sender: 'user',
      timestamp: new Date().toLocaleTimeString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    // Check for emergency keywords
    const emergencyKeywords = ['emergency', '911', '999', 'ambulance', 'chest pain', 'heart attack', 'stroke'];
    const isEmergency = emergencyKeywords.some(keyword => 
      inputMessage.toLowerCase().includes(keyword.toLowerCase())
    );

    if (isEmergency) {
      setTimeout(() => {
        const emergencyResponse = {
          id: Date.now() + 1,
          text: " EMERGENCY DETECTED: This sounds serious! Please call emergency services immediately at 999 or 911! This requires immediate medical attention.",
          sender: 'bot',
          timestamp: new Date().toLocaleTimeString(),
          isEmergency: true
        };
        setMessages(prev => [...prev, emergencyResponse]);
        setIsTyping(false);
      }, 1000);
      return;
    }

    // Send to Rasa and get response
    try {
      const botResponses = await sendMessageToRasa(inputMessage);
      
      setTimeout(() => {
        if (botResponses && botResponses.length > 0) {
          botResponses.forEach((response, index) => {
            setTimeout(() => {
              const botMessage = {
                id: Date.now() + index + 1,
                text: response.text || "I understand your concern. Please describe your symptoms in more detail.",
                sender: 'bot',
                timestamp: new Date().toLocaleTimeString()
              };
              setMessages(prev => [...prev, botMessage]);
              
              // Only stop typing after last message
              if (index === botResponses.length - 1) {
                setIsTyping(false);
              }
            }, index * 800); // Stagger multiple messages
          });
        } else {
          // If no response from Rasa
          const fallbackMessage = {
            id: Date.now() + 1,
            text: "I'm here to help with healthcare questions. Please describe your symptoms or concerns.",
            sender: 'bot',
            timestamp: new Date().toLocaleTimeString()
          };
          setMessages(prev => [...prev, fallbackMessage]);
          setIsTyping(false);
        }
      }, 1000);

    } catch (error) {
      console.error('Error:', error);
      setIsTyping(false);
    }
  };

  // Quick reply buttons
  const quickReplies = [
    { text: "Start Symptom Check", payload: "I need medical help" },
    { text: "Book Appointment", payload: "I want to book an appointment" },
    { text: "Talk to Human", payload: "I need to speak with a healthcare professional" },
    { text: "Hello", payload: "hello" }
  ];

  return (
    <div className="healthcare-chatbot">
      {/* Header */}
      <div className="chat-header">
        <div className="header-content">
          <div className="medical-icon"></div>
          <div className="header-text">
            <h2>Healthcare Assistant</h2>
            <p>AI-Powered Medical Guidance</p>
          </div>
          <div className="status-indicator">
            <span className="status-dot"></span>
            Online
          </div>
        </div>
      </div>

      {/* Chat Messages Area */}
      <div className="chat-messages">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`message ${message.sender} ${message.isEmergency ? 'emergency' : ''}`}
          >
            <div className="message-content">
              <div className="message-text">{message.text}</div>
              <div className="message-time">{message.timestamp}</div>
            </div>
          </div>
        ))}
        
        {/* Typing Indicator */}
        {isTyping && (
  <div className="message bot typing">
    <div className="message-content">
      <div className="typing-indicator">
        <span className="typing-text">Healthcare Assistant is typing</span>
        <span></span>
        <span></span>
        <span></span>
      </div>
    </div>
  </div>
)}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Reply Buttons */}
      <div className="quick-replies">
        {quickReplies.map((reply, index) => (
          <button
            key={index}
            className="quick-reply-btn"
            onClick={() => {
              setInputMessage(reply.payload);
              // Auto-send after a short delay
              setTimeout(() => {
                handleSendMessage({ preventDefault: () => {} });
              }, 100);
            }}
          >
            {reply.text}
          </button>
        ))}
      </div>

      {/* Message Input Form */}
      <form className="chat-input-form" onSubmit={handleSendMessage}>
        <div className="input-container">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="Describe your symptoms or ask a medical question..."
            className="message-input"
            disabled={isTyping}
          />
          <button 
            type="submit" 
            className="send-button"
            disabled={isTyping || !inputMessage.trim()}
          >
            <span className="send-icon"></span>
          </button>
        </div>
      </form>

      {/* Medical Disclaimer */}
      <div className="disclaimer">
        <p> This is an AI assistant for general guidance only. For medical emergencies, call emergency services immediately.</p>
      </div>
    </div>
  );
}

export default App;