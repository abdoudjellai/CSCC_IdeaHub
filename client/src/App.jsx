import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Feed from './pages/Feed.jsx'
import IdeaDetails from './pages/IdeaDetails.jsx'
import Login from './pages/Login.jsx'
import SignUp from './pages/SignUp.jsx'
import Profile from './pages/Profile.jsx'
import MyIdeas from './pages/MyIdeas.jsx'
import ProposeIdea from './pages/ProposeIdea.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Feed />} />
        <Route path="/ideas/:id" element={<IdeaDetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUp />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/my-ideas" element={<MyIdeas />} />
        <Route path="/propose" element={<ProposeIdea />} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
    </Layout>
  )
}
