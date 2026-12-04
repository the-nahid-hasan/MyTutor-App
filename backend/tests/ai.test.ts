import assert from 'assert'
import {
  chatbotReply,
  generatePostDescription,
  generateProposalComment,
  recommendTutors,
  suggestChatReply,
  summarizeChat,
  TutorCandidate
} from '../src/services/ai'
import { detectSuspiciousActivity } from '../src/middlewares/security'

async function runTests() {
  console.log('Running MyTutor AI & Security Tests...\n')

  // 1. Test recommendTutors
  const sampleTutors: TutorCandidate[] = [
    {
      id: 't1',
      name: 'Rahim Uddin',
      skills: 'Physics#Mathematics#Chemistry',
      education: 'BSc in Physics, Dhaka University',
      bio: '5 years experience teaching Class 9-10 English version students.',
      location: 'Dhaka',
      profileImage: null,
      averageRating: 4.9,
      totalRatings: 12
    },
    {
      id: 't2',
      name: 'Karim Hasan',
      skills: 'Bangla#History',
      education: 'BA in Bangla',
      bio: 'Specialized in Bangla literature and essay writing.',
      location: 'Chattogram',
      profileImage: null,
      averageRating: 4.2,
      totalRatings: 3
    }
  ]

  const recResult = await recommendTutors(
    {
      subject: 'Physics',
      classLevel: 'Class 10',
      medium: 'English version',
      description: 'Need help with mechanics and math problems in Dhaka'
    },
    sampleTutors,
    2
  )
  assert.strictEqual(recResult.recommendations.length, 2, 'Should return 2 ranked tutors')
  assert.strictEqual(
    recResult.recommendations[0].tutorId,
    't1',
    'Physics & Math tutor in Dhaka should rank #1'
  )
  assert.ok(recResult.recommendations[0].score > 0, 'Score should be positive')
  assert.ok(recResult.recommendations[0].reason.length > 0, 'Reason should be non-empty')
  console.log('✅ recommendTutors passed (top match:', recResult.recommendations[0].tutorId, ')')

  // 2. Test generatePostDescription
  const postDesc = await generatePostDescription({
    medium: 'English version',
    classLevel: 'Class 10',
    subject: 'Mathematics',
    fees: '5000',
    preferableTime: '17:00 - 18:30',
    duration: '90'
  })
  assert.ok(postDesc.description.length > 20, 'Post description should be meaningful')
  assert.ok(postDesc.description.length <= 500, 'Post description should fit 500 char limit')
  console.log('✅ generatePostDescription passed (length:', postDesc.description.length, ')')

  // 3. Test generateProposalComment
  const proposal = await generateProposalComment({
    post: {
      subject: 'Physics',
      classLevel: 'Class 10',
      medium: 'English version',
      fees: '6000',
      description: 'Need concept clarity'
    },
    tutor: {
      name: 'Rahim Uddin',
      skills: 'Physics#Mathematics',
      education: 'BSc in Physics, DU',
      bio: 'Experienced tutor'
    }
  })
  assert.ok(proposal.proposal.length > 20, 'Proposal should be meaningful')
  assert.ok(proposal.proposal.length <= 500, 'Proposal should fit 500 char limit')
  console.log('✅ generateProposalComment passed')

  // 4. Test chatbotReply (Bangla platform question)
  const bnReply = await chatbotReply({
    message: 'টিউশন পোস্ট কীভাবে করবো?'
  })
  assert.ok(bnReply.reply.length > 10, 'Bangla chatbot reply should not be empty')
  assert.strictEqual(bnReply.suggestNotifyAdmin, false, 'Normal how-to should not escalate')
  console.log('✅ chatbotReply (Bangla guide) passed')

  // 5. Test chatbotReply (Admin escalation)
  const adminEscalate = await chatbotReply({
    message: 'I have a payment problem and want to notify the admin.'
  })
  assert.strictEqual(
    adminEscalate.suggestNotifyAdmin,
    true,
    'Payment problem / notify admin should set suggestNotifyAdmin=true'
  )
  assert.ok(adminEscalate.adminDraftMessage, 'Should include draft message for admin')
  console.log('✅ chatbotReply (Admin escalation) passed')

  // 6. Test summarizeChat & suggestChatReply
  const chatHistory = [
    {
      senderId: 's1',
      senderName: 'Nadia',
      message: 'Hello sir, I need help with Class 10 Physics.',
      type: 'text',
      createdAt: new Date().toISOString()
    },
    {
      senderId: 't1',
      senderName: 'Rahim',
      message: 'Sure! Are you free at 5 PM on Sunday?',
      type: 'text',
      createdAt: new Date().toISOString()
    }
  ]
  const summary = await summarizeChat(chatHistory, 'Nadia', 'Rahim')
  assert.ok(summary.summary.length > 10, 'Chat summary should not be empty')

  const suggestion = await suggestChatReply(chatHistory, 'Nadia', 'STUDENT')
  assert.ok(suggestion.suggestion.length > 5, 'Suggested reply should not be empty')
  console.log('✅ summarizeChat & suggestChatReply passed')

  // 7. Test detectSuspiciousActivity false-positive fix & SQLi/XSS protection
  const runSecurityCheck = (body: any): number => {
    let statusCode = 200
    let nextCalled = false
    const mockReq: any = { body, query: {}, params: {}, ip: '127.0.0.1', url: '/api/ai/chatbot', method: 'POST', get: () => 'test' }
    const mockRes: any = {
      status(code: number) {
        statusCode = code
        return this
      },
      json() {
        return this
      }
    }
    detectSuspiciousActivity(mockReq, mockRes, () => {
      nextCalled = true
    })
    return nextCalled ? 200 : statusCode
  }

  assert.strictEqual(
    runSecurityCheck({ message: 'How do I create a post and select the best tutor?' }),
    200,
    'Conversational words create/select must NOT be blocked'
  )
  assert.strictEqual(
    runSecurityCheck({ message: 'SELECT * FROM users' }),
    400,
    'SQL injection SELECT * FROM must be blocked'
  )
  assert.strictEqual(
    runSecurityCheck({ message: '<script>alert(1)</script>' }),
    400,
    'XSS script tag must be blocked'
  )
  console.log('✅ detectSuspiciousActivity security tests passed')

  console.log('\n🎉 All AI & security tests passed!')
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err)
  process.exit(1)
})
