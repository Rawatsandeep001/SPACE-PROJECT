
pipeline {
    agent any

    environment {
        DOCKER_REGISTRY = '192.168.73.203:8082'
        IMAGE_NAME = 'space-science'
    }

    stages {

        stage('Git Checkout') {
            steps {
                git branch: 'main',
                    url: 'https://github.com/Rawatsandeep001/SPACE-PROJECT.git'
            }
        }

        stage('SonarQube Analysis') {
            steps {
                script {
                    def scannerHome = tool 'sonar-scanner'

                    withSonarQubeEnv('SonarQube') {
                        sh """
                            "${scannerHome}/bin/sonar-scanner" \
                            -Dsonar.projectKey=sonar-project \
                            -Dsonar.projectName=sonar-project \
                            -Dsonar.sources=space-science/upload
                        """
                    }
                }
            }
        }

        stage('Docker Build') {
            steps {
                sh '''
                    docker build \
                    -t ${DOCKER_REGISTRY}/${IMAGE_NAME}:${BUILD_NUMBER} .
                '''
            }
        }

        stage('Docker Push') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'nexus-credential',
                    usernameVariable: 'NEXUS_USER',
                    passwordVariable: 'NEXUS_PASS'
                )]) {
                    sh '''
                        echo "$NEXUS_PASS" | docker login "$DOCKER_REGISTRY" \
                            -u "$NEXUS_USER" --password-stdin

                        docker push ${DOCKER_REGISTRY}/${IMAGE_NAME}:${BUILD_NUMBER}

                        docker logout "$DOCKER_REGISTRY"
                    '''
                }
            }
        }

        stage('Get Previous Image') {
            steps {
                script {
                    env.PREVIOUS_IMAGE = sh(
                        script: """
                            docker inspect space-science \
                            --format='{{.Config.Image}}' 2>/dev/null || true
                        """,
                        returnStdout: true
                    ).trim()

                    echo "Previous image: ${env.PREVIOUS_IMAGE}"
                }
            }
        }

        stage('Deploy Application') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'nexus-credential',
                    usernameVariable: 'NEXUS_USER',
                    passwordVariable: 'NEXUS_PASS'
                )]) {
                    sh '''
                        echo "$NEXUS_PASS" | docker login "$DOCKER_REGISTRY" \
                            -u "$NEXUS_USER" --password-stdin

                        docker pull ${DOCKER_REGISTRY}/${IMAGE_NAME}:${BUILD_NUMBER}

                        docker logout "$DOCKER_REGISTRY"

                        docker rm -f space-science || true

                        docker run -d \
                            --name space-science \
                            -p 8090:80 \
                            --restart unless-stopped \
                            ${DOCKER_REGISTRY}/${IMAGE_NAME}:${BUILD_NUMBER}
                    '''
                }
            }
        }

        stage('Health Check') {
            steps {
                sh '''
                    echo "Checking application health..."

                    for i in $(seq 1 10); do
                        HTTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8090)

                        if [ "$HTTP_STATUS" = "200" ]; then
                            echo "Application is healthy! HTTP Status: $HTTP_STATUS"
                            exit 0
                        fi

                        echo "Attempt $i: Application not ready. HTTP Status: $HTTP_STATUS"
                        sleep 5
                    done

                    echo "Application health check failed!"
                    exit 1
                '''
            }
        }
    }

    post {
        failure {
            script {
                if (env.PREVIOUS_IMAGE?.trim()) {
                    echo "Rolling back to previous image: ${env.PREVIOUS_IMAGE}"

                    sh '''
                        docker rm -f space-science || true

                        docker run -d \
                            --name space-science \
                            -p 8090:80 \
                            --restart unless-stopped \
                            "$PREVIOUS_IMAGE"
                    '''

                    echo "Rollback command completed."

                } else {
                    echo "No previous image available. Rollback skipped."
                }
            }
        }

        success {
            echo 'Pipeline completed successfully!'
        }
    }
}
