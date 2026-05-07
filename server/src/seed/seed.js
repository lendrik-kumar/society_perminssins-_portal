const db = require('../db/database')
const fs = require('fs')
const path = require('path')
const { hashPassword } = require('../utils/passwords')

async function seed() {
  const connection = await db.getConnection()
  try {
    // Optionally init schema if not done by docker
    const initSqlPath = path.join(__dirname, '..', 'db', 'init.sql')
    if (fs.existsSync(initSqlPath)) {
      const sql = fs.readFileSync(initSqlPath, 'utf-8')
      // mysql2/promise execute won't run multiple statements easily without multipleStatements: true
      // assuming the docker container handles init.sql, we skip doing it here.
    }

    await connection.beginTransaction()

    const [soc1] = await connection.query(
      `INSERT INTO Society (name, description, founding_date, category, email, contact_number)
       VALUES (?, ?, ?, ?, ?, ?)`,
      ['Tech Innovators', 'Technical innovation and hackathons', '2020-08-15', 'technical', 'tech@college.edu', '9999999999']
    )
    const society1 = soc1.insertId

    const [soc2] = await connection.query(
      `INSERT INTO Society (name, description, founding_date, category, email, contact_number)
       VALUES (?, ?, ?, ?, ?, ?)`,
      ['Cultural Circle', 'Cultural events and festivals', '2019-03-10', 'cultural', 'culture@college.edu', '9888888888']
    )
    const society2 = soc2.insertId

    const [mem1] = await connection.query(
      `INSERT INTO Member (enrollment_number, name, email, phone, department, year, password_hash, role, society_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ['ENR001', 'Admin User', 'admin@college.edu', '9111111111', 'CSE', 4, hashPassword('admin123'), 'admin', society1]
    )
    const adminId = mem1.insertId

    const [mem2] = await connection.query(
      `INSERT INTO Member (enrollment_number, name, email, phone, department, year, password_hash, role, society_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ['ENR002', 'Faculty Advisor', 'advisor@college.edu', '9222222222', 'CSE', 5, hashPassword('advisor123'), 'faculty_advisor', society1]
    )
    const facultyId = mem2.insertId

    const [mem3] = await connection.query(
      `INSERT INTO Member (enrollment_number, name, email, phone, department, year, password_hash, role, society_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ['ENR003', 'Student Member', 'member@college.edu', '9333333333', 'CSE', 2, hashPassword('member123'), 'member', society1]
    )
    const memberId = mem3.insertId

    const [pos1] = await connection.query(
      `INSERT INTO \`Position\` (position_name, description, authority_level, approval_privilege, responsibilities)
       VALUES (?, ?, ?, ?, ?)`,
      ['General Secretary', 'Overall society operations', 9, 'level1', 'Approves event proposals']
    )
    const positionGs = pos1.insertId

    const [pos2] = await connection.query(
      `INSERT INTO \`Position\` (position_name, description, authority_level, approval_privilege, responsibilities)
       VALUES (?, ?, ?, ?, ?)`,
      ['Technical Secretary', 'Technical events and workshops', 7, 'level1', 'Endorses technical events']
    )
    const positionTs = pos2.insertId

    await connection.query(
      `INSERT INTO Member_Position (member_id, position_id, society_id) VALUES (?, ?, ?)`,
      [adminId, positionGs, society1]
    )
    await connection.query(
      `INSERT INTO Member_Position (member_id, position_id, society_id) VALUES (?, ?, ?)`,
      [memberId, positionTs, society1]
    )

    await connection.query(
      `INSERT INTO Venue (venue_name, location, capacity, facilities) VALUES (?, ?, ?, ?)`,
      ['Main Auditorium', 'Block A', 600, 'Stage, Projector, Sound']
    )
    await connection.query(
      `INSERT INTO Venue (venue_name, location, capacity, facilities) VALUES (?, ?, ?, ?)`,
      ['Innovation Lab', 'Block C', 120, 'Computers, Projector']
    )

    await connection.query(
      `INSERT INTO Resource (resource_name, resource_type, quantity_available) VALUES (?, ?, ?)`,
      ['Projector', 'av', 5]
    )
    await connection.query(
      `INSERT INTO Resource (resource_name, resource_type, quantity_available) VALUES (?, ?, ?)`,
      ['Chairs', 'furniture', 200]
    )
    await connection.query(
      `INSERT INTO Resource (resource_name, resource_type, quantity_available) VALUES (?, ?, ?)`,
      ['Microphones', 'equipment', 10]
    )

    await connection.commit()
    return { society1, society2, adminId, facultyId, memberId }
  } catch (err) {
    await connection.rollback()
    throw err
  } finally {
    connection.release()
  }
}

if (require.main === module) {
  seed()
    .then(result => {
      console.log('Seed completed:', result)
      process.exit(0)
    })
    .catch(error => {
      console.error('Seed failed:', error.message)
      process.exit(1)
    })
}

module.exports = seed
